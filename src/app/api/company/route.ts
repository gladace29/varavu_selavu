import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";
import { convertToBase } from "@/lib/finance";

export async function PATCH(req: Request) {
  return withAuth(
    async (user) => {
      const body = await req.json();
      const updated = await prisma.company.update({
        where: { id: user.companyId },
        data: {
          ...(body.name !== undefined ? { name: String(body.name) } : {}),
          ...(body.baseCurrency !== undefined
            ? { baseCurrency: body.baseCurrency === "USD" ? "USD" : "INR" }
            : {}),
          ...(body.cashBalance !== undefined
            ? { cashBalance: Number(body.cashBalance) }
            : {}),
          ...(body.monthlyRevenue !== undefined
            ? { monthlyRevenue: Number(body.monthlyRevenue) }
            : {}),
          ...(body.exchangeRateUsdToInr !== undefined
            ? { exchangeRateUsdToInr: Number(body.exchangeRateUsdToInr) }
            : {}),
          ...(body.gstNumber !== undefined
            ? { gstNumber: String(body.gstNumber) }
            : {}),
        },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "COMPANY_UPDATED",
          details: `${user.name} updated company financial settings`,
        },
      });

      return NextResponse.json({ company: updated });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}

export async function POST(req: Request) {
  return withAuth(
    async (user) => {
      const {
        type = "REVENUE",
        description,
        amount,
        currency = user.company.baseCurrency,
      } = await req.json();
      const numAmount = Number(amount);
      if (!description || !numAmount || numAmount <= 0) {
        return jsonError("Description and positive amount are required");
      }

      const amountInBase = convertToBase(
        numAmount,
        currency,
        user.company.baseCurrency,
        user.company.exchangeRateUsdToInr
      );

      const tx = await prisma.cashTransaction.create({
        data: {
          companyId: user.companyId,
          type,
          description: String(description).trim(),
          amount: numAmount,
          currency,
          amountInBase,
        },
      });

      await prisma.company.update({
        where: { id: user.companyId },
        data: { cashBalance: { increment: amountInBase } },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "CASH_INFLOW",
          details: `${user.name} recorded ${type}: ${currency} ${numAmount} (${description})`,
        },
      });

      return NextResponse.json({ transaction: tx }, { status: 201 });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}
