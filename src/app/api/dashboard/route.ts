import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { convertToBase } from "@/lib/finance";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companyId = user.companyId;
  const company = user.company;

  const [users, budgets, subscriptions, debts, expenses, cashTransactions, auditLogs] =
    await Promise.all([
      prisma.user.findMany({
        where: { companyId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          title: true,
          department: true,
          monthlySpendLimit: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.departmentBudget.findMany({
        where: { companyId },
        orderBy: { monthlyLimit: "desc" },
      }),
      prisma.saasSubscription.findMany({
        where: { companyId },
        include: { department: true },
        orderBy: { nextRenewalDate: "asc" },
      }),
      prisma.debt.findMany({
        where: { companyId },
        include: {
          repayments: {
            orderBy: { paymentDate: "desc" },
          },
        },
        orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
      }),
      prisma.expense.findMany({
        where: { companyId },
        include: {
          spentBy: { select: { id: true, name: true, role: true, title: true } },
          approvedBy: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
        orderBy: { expenseDate: "desc" },
      }),
      prisma.cashTransaction.findMany({
        where: { companyId },
        orderBy: { date: "desc" },
      }),
      prisma.auditLog.findMany({
        where: { companyId },
        include: { actor: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const validExpenses = expenses.filter((e) => e.status !== "REJECTED");
  const recent30dExpenses = validExpenses.filter(
    (e) => new Date(e.expenseDate) >= thirtyDaysAgo
  );

  // Debt & Loan obligations
  const activeDebts = debts.filter((d) => d.status === "ACTIVE");
  const totalDebtRemaining = debts
    .filter((d) => d.status !== "PAID_OFF")
    .reduce(
      (sum, d) =>
        sum +
        convertToBase(
          d.remainingBalance,
          d.currency,
          company.baseCurrency,
          company.exchangeRateUsdToInr
        ),
      0
    );

  const monthlyDebtService = activeDebts.reduce((sum, d) => {
    const baseEmi = convertToBase(
      d.monthlyEmi,
      d.currency,
      company.baseCurrency,
      company.exchangeRateUsdToInr
    );
    if (d.repaymentFrequency === "WEEKLY") return sum + baseEmi * 4.33;
    if (d.repaymentFrequency === "QUARTERLY") return sum + baseEmi / 3;
    return sum + baseEmi;
  }, 0);

  const activeDebtPlatforms = new Set(
    activeDebts.map((d) => d.platformName.toLowerCase())
  ).size;

  const nextDebtDueDate =
    activeDebts.length > 0
      ? activeDebts
          .map((d) => new Date(d.nextDueDate))
          .sort((a, b) => a.getTime() - b.getTime())[0]
          .toISOString()
      : null;

  const grossBurnMonthly =
    recent30dExpenses.reduce((sum, e) => sum + e.amountInBase, 0) +
    Math.round(monthlyDebtService);
  const netBurnMonthly = grossBurnMonthly - company.monthlyRevenue;
  const runwayMonths =
    netBurnMonthly > 0
      ? Math.round((company.cashBalance / netBurnMonthly) * 10) / 10
      : 999;

  const companyMoneyTotal30d = recent30dExpenses
    .filter((e) => e.fundingSource === "COMPANY_MONEY")
    .reduce((sum, e) => sum + e.amountInBase, 0);

  const reimbursablePendingTotal = expenses
    .filter(
      (e) =>
        e.fundingSource === "REIMBURSABLE" &&
        (e.status === "PENDING" || e.status === "APPROVED")
    )
    .reduce((sum, e) => sum + e.amountInBase, 0);

  const pendingApprovalsCount = expenses.filter(
    (e) => e.status === "PENDING"
  ).length;

  const gstInputCredit30d = recent30dExpenses.reduce(
    (sum, e) => sum + e.gstAmount,
    0
  );

  const missingReceiptsCount = validExpenses.filter(
    (e) => !e.receiptRef || e.receiptRef.trim() === ""
  ).length;

  const flaggedAnomaliesCount = validExpenses.filter(
    (e) => e.isAnomalyFlag || e.isDuplicateFlag
  ).length;

  // Monthly burn trend (last 4 months)
  const monthlyMap = new Map<string, { label: string; burn: number; companyMoney: number; reimbursable: number }>();
  for (let i = 3; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    monthlyMap.set(key, { label, burn: 0, companyMoney: 0, reimbursable: 0 });
  }

  for (const e of validExpenses) {
    const d = new Date(e.expenseDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.burn += e.amountInBase;
      if (e.fundingSource === "COMPANY_MONEY") {
        bucket.companyMoney += e.amountInBase;
      } else {
        bucket.reimbursable += e.amountInBase;
      }
    }
  }

  // Category breakdown (30d)
  const catMap = new Map<string, number>();
  for (const e of recent30dExpenses) {
    catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amountInBase);
  }
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  // Director / User spend accountability
  const directorSpendSummary = users.map((u) => {
    const userExps = recent30dExpenses.filter((e) => e.spentByUserId === u.id);
    const companyMoneySpent = userExps
      .filter((e) => e.fundingSource === "COMPANY_MONEY")
      .reduce((s, e) => s + e.amountInBase, 0);
    const reimbursableOwed = expenses
      .filter(
        (e) =>
          e.spentByUserId === u.id &&
          e.fundingSource === "REIMBURSABLE" &&
          (e.status === "PENDING" || e.status === "APPROVED")
      )
      .reduce((s, e) => s + e.amountInBase, 0);
    const total30d = userExps.reduce((s, e) => s + e.amountInBase, 0);
    return {
      ...u,
      companyMoneySpent,
      reimbursableOwed,
      total30d,
    };
  });

  // Department budget utilization (30d)
  const budgetSummary = budgets.map((b) => {
    const spent = recent30dExpenses
      .filter((e) => e.departmentId === b.id)
      .reduce((s, e) => s + e.amountInBase, 0);
    const utilization = b.monthlyLimit > 0 ? spent / b.monthlyLimit : 0;
    return {
      ...b,
      spent,
      utilization,
      isOverThreshold: utilization >= b.alertThreshold,
      isOverBudget: utilization >= 1,
    };
  });

  // SaaS Monthly Recurring Burn
  const activeSaasMonthly = subscriptions
    .filter((s) => s.status === "ACTIVE")
    .reduce((sum, s) => {
      const baseAmt = convertToBase(
        s.amount,
        s.currency,
        company.baseCurrency,
        company.exchangeRateUsdToInr
      );
      return sum + (s.billingCycle === "YEARLY" ? baseAmt / 12 : baseAmt);
    }, 0);

  return NextResponse.json({
    currentUser: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
      department: user.department,
      monthlySpendLimit: user.monthlySpendLimit,
    },
    company,
    metrics: {
      grossBurnMonthly,
      netBurnMonthly,
      runwayMonths,
      companyMoneyTotal30d,
      reimbursablePendingTotal,
      pendingApprovalsCount,
      gstInputCredit30d,
      missingReceiptsCount,
      flaggedAnomaliesCount,
      activeSaasMonthly: Math.round(activeSaasMonthly),
      totalDebtRemaining: Math.round(totalDebtRemaining),
      activeDebtPlatforms,
      monthlyDebtService: Math.round(monthlyDebtService),
      nextDebtDueDate,
    },
    monthlyTrend: Array.from(monthlyMap.values()),
    categoryBreakdown,
    directorSpendSummary,
    budgets: budgetSummary,
    subscriptions,
    debts,
    expenses,
    cashTransactions,
    auditLogs,
    users,
  });
}
