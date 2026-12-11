import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { convertToBase, inferCategoryFromText } from "@/lib/finance";

interface CsvRowInput {
  date?: string;
  vendor: string;
  description?: string;
  amount: number;
  currency?: string;
  fundingSource?: string;
  paymentMethod?: string;
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { rows } = (await req.json()) as { rows: CsvRowInput[] };
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: "No CSV rows provided" },
        { status: 400 }
      );
    }

    const existingExpenses = await prisma.expense.findMany({
      where: { companyId: user.companyId },
      select: { vendor: true, amount: true, expenseDate: true, amountInBase: true },
    });

    let importedCount = 0;
    let flaggedCount = 0;
    let totalCompanyCashDeducted = 0;

    for (const row of rows) {
      const amount = Math.abs(Number(row.amount));
      if (!row.vendor || !amount || Number.isNaN(amount)) continue;

      const currency = row.currency === "USD" ? "USD" : user.company.baseCurrency;
      const amountInBase = convertToBase(
        amount,
        currency,
        user.company.baseCurrency,
        user.company.exchangeRateUsdToInr
      );
      const expenseDate = row.date ? new Date(row.date) : new Date();
      const vendorClean = String(row.vendor).trim();
      const descClean = String(row.description || vendorClean).trim();
      const category = inferCategoryFromText(`${vendorClean} ${descClean}`);
      const fundingSource =
        row.fundingSource === "REIMBURSABLE" ? "REIMBURSABLE" : "COMPANY_MONEY";
      const paymentMethod =
        row.paymentMethod ||
        (fundingSource === "COMPANY_MONEY"
          ? "Company Bank (ICICI Current)"
          : "Personal Card / UPI");

      // Duplicate check against existing DB
      const isDuplicate = existingExpenses.some((e) => {
        const diffHours =
          Math.abs(new Date(e.expenseDate).getTime() - expenseDate.getTime()) /
          (1000 * 60 * 60);
        return (
          e.vendor.toLowerCase() === vendorClean.toLowerCase() &&
          Math.abs(e.amount - amount) < 0.01 &&
          diffHours <= 72
        );
      });

      if (isDuplicate) flaggedCount++;

      const gstRate = category === "Payroll & Contractors" ? 0 : 18;
      const gstAmount = Math.round(amountInBase * (gstRate / 100));

      const created = await prisma.expense.create({
        data: {
          companyId: user.companyId,
          spentByUserId: user.id,
          approvedByUserId: isDuplicate ? null : user.id,
          vendor: vendorClean,
          description: descClean,
          amount,
          currency,
          amountInBase,
          fundingSource,
          paymentMethod,
          category,
          status: isDuplicate ? "PENDING" : "APPROVED",
          isTaxDeductible: true,
          gstRate,
          gstAmount,
          isDuplicateFlag: isDuplicate,
          anomalyReason: isDuplicate
            ? "CSV Import: Potential duplicate transaction within 72 hours"
            : null,
          expenseDate,
        },
      });

      existingExpenses.push({
        vendor: created.vendor,
        amount: created.amount,
        expenseDate: created.expenseDate,
        amountInBase: created.amountInBase,
      });

      if (fundingSource === "COMPANY_MONEY" && !isDuplicate) {
        totalCompanyCashDeducted += amountInBase;
      }
      importedCount++;
    }

    if (totalCompanyCashDeducted > 0) {
      await prisma.company.update({
        where: { id: user.companyId },
        data: { cashBalance: { decrement: totalCompanyCashDeducted } },
      });
    }

    await prisma.auditLog.create({
      data: {
        companyId: user.companyId,
        actorUserId: user.id,
        action: "CSV_IMPORTED",
        details: `${user.name} imported ${importedCount} bank/card transactions (${flaggedCount} flagged as potential duplicates)`,
      },
    });

    return NextResponse.json({
      importedCount,
      flaggedCount,
      totalCompanyCashDeducted,
    });
  } catch (err) {
    console.error("CSV import error:", err);
    return NextResponse.json({ error: "CSV import failed" }, { status: 500 });
  }
}
