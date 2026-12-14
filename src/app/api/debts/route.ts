import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";

const VALID_LOAN_TYPES = new Set([
  "TERM_LOAN",
  "CREDIT_LINE",
  "REVENUE_BASED",
  "VENTURE_DEBT",
  "BNPL",
  "OTHER",
]);

const VALID_FREQUENCIES = new Set(["MONTHLY", "WEEKLY", "QUARTERLY"]);

export async function GET() {
  return withAuth(async (user) => {
    const debts = await prisma.debt.findMany({
      where: { companyId: user.companyId },
      include: {
        repayments: {
          orderBy: { paymentDate: "desc" },
        },
      },
      orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
    });

    return NextResponse.json({ debts });
  });
}

export async function POST(req: Request) {
  return withAuth(
    async (user) => {
      const body = await req.json();
      const {
        platformName,
        loanType = "TERM_LOAN",
        principalAmount,
        remainingBalance,
        currency = user.company.baseCurrency,
        interestRate = 0,
        monthlyEmi,
        repaymentFrequency = "MONTHLY",
        startDate,
        endDate,
        nextDueDate,
        notes = "",
      } = body;

      const cleanPlatform = String(platformName || "").trim();
      const principal = Number(principalAmount);
      const emi = Number(monthlyEmi);

      if (!cleanPlatform || !Number.isFinite(principal) || principal <= 0) {
        return jsonError("Platform name and a positive principal amount are required");
      }
      if (!Number.isFinite(emi) || emi < 0) {
        return jsonError("Valid EMI / installment amount is required");
      }
      if (!endDate) {
        return jsonError("Ending duration / maturity date is required");
      }

      const start = startDate ? new Date(startDate) : new Date();
      const end = new Date(endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return jsonError("Invalid start or end date");
      }
      if (end < start) {
        return jsonError("End date must be on or after start date");
      }

      const remaining =
        remainingBalance !== undefined && remainingBalance !== ""
          ? Math.max(0, Number(remainingBalance))
          : principal;

      const nextDue = nextDueDate
        ? new Date(nextDueDate)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      const safeType = VALID_LOAN_TYPES.has(loanType) ? loanType : "TERM_LOAN";
      const safeFreq = VALID_FREQUENCIES.has(repaymentFrequency)
        ? repaymentFrequency
        : "MONTHLY";
      const safeCurr = currency === "USD" ? "USD" : "INR";

      const debt = await prisma.debt.create({
        data: {
          companyId: user.companyId,
          platformName: cleanPlatform,
          loanType: safeType,
          principalAmount: principal,
          remainingBalance: remaining,
          currency: safeCurr,
          interestRate: Math.max(0, Number(interestRate) || 0),
          monthlyEmi: emi,
          repaymentFrequency: safeFreq,
          startDate: start,
          endDate: end,
          nextDueDate: nextDue,
          status: remaining <= 0 ? "PAID_OFF" : "ACTIVE",
          notes: notes ? String(notes).trim() : null,
        },
        include: { repayments: true },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "DEBT_ADDED",
          details: `${user.name} added ${safeType} from ${cleanPlatform}: ${safeCurr} ${principal.toLocaleString()} (ends ${end.toISOString().slice(0, 10)})`,
        },
      });

      return NextResponse.json({ debt }, { status: 201 });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}
