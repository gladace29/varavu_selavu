import { NextResponse } from "next/server";
import { getSessionUser, canApproveExpenses } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { convertToBase } from "@/lib/finance";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expenses = await prisma.expense.findMany({
    where: { companyId: user.companyId },
    include: {
      spentBy: { select: { id: true, name: true, role: true, title: true } },
      approvedBy: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
    },
    orderBy: { expenseDate: "desc" },
  });

  return NextResponse.json({ expenses });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      vendor,
      description,
      amount,
      currency = user.company.baseCurrency,
      fundingSource = "COMPANY_MONEY",
      paymentMethod = "Company Card (HDFC Corp)",
      category = "Other",
      departmentId = null,
      spentByUserId = user.id,
      isTaxDeductible = true,
      gstRate = 0,
      receiptRef = "",
      isRecurring = false,
      expenseDate,
    } = body;

    const numericAmount = Number(amount);
    if (!vendor || !numericAmount || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Vendor and a positive amount are required" },
        { status: 400 }
      );
    }

    const amountInBase = convertToBase(
      numericAmount,
      currency,
      user.company.baseCurrency,
      user.company.exchangeRateUsdToInr
    );
    const numericGstRate = Number(gstRate) || 0;
    const gstAmount = Math.round(amountInBase * (numericGstRate / 100));

    const parsedDate = expenseDate ? new Date(expenseDate) : new Date();

    // Check for duplicate within 72 hours (same vendor & similar amount)
    const threeDaysMs = 72 * 60 * 60 * 1000;
    const recentSameVendor = await prisma.expense.findMany({
      where: {
        companyId: user.companyId,
        vendor: { equals: String(vendor).trim() },
        expenseDate: {
          gte: new Date(parsedDate.getTime() - threeDaysMs),
          lte: new Date(parsedDate.getTime() + threeDaysMs),
        },
      },
    });

    const isDuplicateFlag = recentSameVendor.some(
      (e) => Math.abs(e.amount - numericAmount) < 0.01
    );

    // Check for spend spike (>1.5x historical average for same vendor)
    const vendorHistory = await prisma.expense.findMany({
      where: {
        companyId: user.companyId,
        vendor: { equals: String(vendor).trim() },
      },
      select: { amountInBase: true },
    });

    let isAnomalyFlag = false;
    let anomalyReason: string | null = null;
    if (isDuplicateFlag) {
      anomalyReason = "Potential duplicate charge within 72 hours";
    } else if (vendorHistory.length >= 1) {
      const avg =
        vendorHistory.reduce((s, e) => s + e.amountInBase, 0) /
        vendorHistory.length;
      if (amountInBase > avg * 1.5 && amountInBase > 5000) {
        isAnomalyFlag = true;
        anomalyReason = `Spend is ${Math.round(((amountInBase - avg) / avg) * 100)}% above historical ${vendor} average`;
      }
    }

    // Directors/Founders logging Company Money can auto-approve unless flagged
    const autoApprove =
      canApproveExpenses(user.role) &&
      fundingSource === "COMPANY_MONEY" &&
      !isDuplicateFlag &&
      !isAnomalyFlag;

    const status = autoApprove ? "APPROVED" : "PENDING";

    const expense = await prisma.expense.create({
      data: {
        companyId: user.companyId,
        spentByUserId: String(spentByUserId),
        approvedByUserId: autoApprove ? user.id : null,
        departmentId: departmentId || null,
        vendor: String(vendor).trim(),
        description: String(description || vendor).trim(),
        amount: numericAmount,
        currency,
        amountInBase,
        fundingSource,
        paymentMethod,
        category,
        status,
        isTaxDeductible: Boolean(isTaxDeductible),
        gstRate: numericGstRate,
        gstAmount,
        receiptRef: receiptRef ? String(receiptRef).trim() : null,
        isRecurring: Boolean(isRecurring),
        isDuplicateFlag,
        isAnomalyFlag,
        anomalyReason,
        expenseDate: parsedDate,
      },
      include: {
        spentBy: { select: { id: true, name: true, role: true, title: true } },
        department: { select: { id: true, name: true } },
      },
    });

    // If paid from Company Money & auto-approved, deduct from company cashBalance
    if (fundingSource === "COMPANY_MONEY" && status === "APPROVED") {
      await prisma.company.update({
        where: { id: user.companyId },
        data: { cashBalance: { decrement: amountInBase } },
      });
    }

    await prisma.auditLog.create({
      data: {
        companyId: user.companyId,
        actorUserId: user.id,
        action: "EXPENSE_CREATED",
        details: `${user.name} logged ${currency} ${numericAmount} at ${vendor} (${
          fundingSource === "COMPANY_MONEY" ? "Company Money" : "Out-of-Pocket Reimbursable"
        })`,
      },
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    console.error("Create expense error:", err);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}
