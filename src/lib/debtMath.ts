import { DebtItem } from "@/types/spend";
import { convertToBase } from "./finance";

export interface RepaymentFlowRow {
  period: number;
  dueDate: string;
  payment: number;
  principal: number;
  interest: number;
  remainingAfter: number;
}

export interface DebtFlowProjection {
  schedule: RepaymentFlowRow[];
  estimatedTotalInterest: number;
  estimatedPeriodsRemaining: number;
  projectedPayoffDate: string | null;
  isEmiInsufficient: boolean;
}

function addPeriod(date: Date, frequency: DebtItem["repaymentFrequency"], steps: number): Date {
  const d = new Date(date);
  if (frequency === "WEEKLY") {
    d.setDate(d.getDate() + 7 * steps);
  } else if (frequency === "QUARTERLY") {
    d.setMonth(d.getMonth() + 3 * steps);
  } else {
    d.setMonth(d.getMonth() + steps);
  }
  return d;
}

function periodRate(annualRatePct: number, frequency: DebtItem["repaymentFrequency"]): number {
  const annual = Math.max(0, annualRatePct) / 100;
  if (frequency === "WEEKLY") return annual / 52;
  if (frequency === "QUARTERLY") return annual / 4;
  return annual / 12;
}

export function buildRepaymentFlow(
  debt: DebtItem,
  extraPerPeriod = 0,
  maxRows = 60
): DebtFlowProjection {
  if (debt.status === "PAID_OFF" || debt.remainingBalance <= 0) {
    return {
      schedule: [],
      estimatedTotalInterest: 0,
      estimatedPeriodsRemaining: 0,
      projectedPayoffDate: null,
      isEmiInsufficient: false,
    };
  }

  const r = periodRate(debt.interestRate, debt.repaymentFrequency);
  const installment = Math.max(0, debt.monthlyEmi + extraPerPeriod);
  const firstInterest = debt.remainingBalance * r;

  if (installment <= 0 || (r > 0 && installment <= firstInterest)) {
    return {
      schedule: [],
      estimatedTotalInterest: 0,
      estimatedPeriodsRemaining: 0,
      projectedPayoffDate: null,
      isEmiInsufficient: true,
    };
  }

  let balance = debt.remainingBalance;
  let totalInterest = 0;
  const schedule: RepaymentFlowRow[] = [];
  const baseDue = new Date(debt.nextDueDate);
  let period = 0;

  while (balance > 0.01 && period < 360) {
    period += 1;
    const interest = Math.round(balance * r * 100) / 100;
    const payment = Math.min(balance + interest, installment);
    const principal = Math.max(0, Math.round((payment - interest) * 100) / 100);
    balance = Math.max(0, Math.round((balance - principal) * 100) / 100);
    totalInterest += interest;

    if (schedule.length < maxRows) {
      schedule.push({
        period,
        dueDate: addPeriod(baseDue, debt.repaymentFrequency, period - 1).toISOString(),
        payment: Math.round(payment * 100) / 100,
        principal,
        interest,
        remainingAfter: balance,
      });
    }
  }

  const lastDate = addPeriod(baseDue, debt.repaymentFrequency, Math.max(0, period - 1));

  return {
    schedule,
    estimatedTotalInterest: Math.round(totalInterest),
    estimatedPeriodsRemaining: period,
    projectedPayoffDate: lastDate.toISOString(),
    isEmiInsufficient: false,
  };
}

export interface PayoffStrategyResult {
  strategy: "AVALANCHE" | "SNOWBALL";
  baselineMonths: number;
  acceleratedMonths: number;
  monthsSaved: number;
  baselineInterest: number;
  acceleratedInterest: number;
  interestSaved: number;
  targetOrder: Array<{
    id: string;
    platformName: string;
    remainingInBase: number;
    interestRate: number;
    monthlyEmiInBase: number;
  }>;
}

function toMonthlyEmiInBase(
  debt: DebtItem,
  baseCurrency: "INR" | "USD",
  usdToInrRate: number
): number {
  const base = convertToBase(debt.monthlyEmi, debt.currency, baseCurrency, usdToInrRate);
  if (debt.repaymentFrequency === "WEEKLY") return base * 4.33;
  if (debt.repaymentFrequency === "QUARTERLY") return base / 3;
  return base;
}

function simulatePortfolio(
  activeDebts: DebtItem[],
  extraMonthlyBudget: number,
  strategy: "AVALANCHE" | "SNOWBALL",
  baseCurrency: "INR" | "USD",
  usdToInrRate: number
): { months: number; totalInterest: number } {
  const state = activeDebts
    .filter((d) => d.remainingBalance > 0)
    .map((d) => ({
      id: d.id,
      balance: convertToBase(d.remainingBalance, d.currency, baseCurrency, usdToInrRate),
      monthlyRate: Math.max(0, d.interestRate) / 100 / 12,
      minEmi: Math.max(1, toMonthlyEmiInBase(d, baseCurrency, usdToInrRate)),
      interestRate: d.interestRate,
    }));

  if (state.length === 0) return { months: 0, totalInterest: 0 };

  // Sort priority: Avalanche = highest APR first, Snowball = lowest balance first
  state.sort((a, b) =>
    strategy === "AVALANCHE"
      ? b.interestRate - a.interestRate
      : a.balance - b.balance
  );

  let months = 0;
  let totalInterest = 0;

  while (state.some((s) => s.balance > 0.5) && months < 240) {
    months += 1;
    let freedEmiPool = extraMonthlyBudget;

    // Apply monthly interest and minimum EMI for all active loans
    for (const loan of state) {
      if (loan.balance <= 0.5) {
        freedEmiPool += loan.minEmi;
        continue;
      }
      const interest = loan.balance * loan.monthlyRate;
      totalInterest += interest;
      const payment = Math.min(loan.balance + interest, loan.minEmi);
      loan.balance = Math.max(0, loan.balance + interest - payment);
      if (loan.balance <= 0.5) {
        freedEmiPool += Math.max(0, loan.minEmi - payment);
        loan.balance = 0;
      }
    }

    // Apply extra + freed EMI pool to priority loan(s)
    for (const loan of state) {
      if (freedEmiPool <= 0.5) break;
      if (loan.balance <= 0.5) continue;
      const extraPay = Math.min(loan.balance, freedEmiPool);
      loan.balance = Math.max(0, loan.balance - extraPay);
      freedEmiPool -= extraPay;
    }
  }

  return { months, totalInterest: Math.round(totalInterest) };
}

export function computePayoffStrategies(
  debts: DebtItem[],
  extraMonthlyBudget: number,
  baseCurrency: "INR" | "USD",
  usdToInrRate: number
): { avalanche: PayoffStrategyResult; snowball: PayoffStrategyResult } {
  const activeDebts = debts.filter(
    (d) => d.status === "ACTIVE" && d.remainingBalance > 0
  );

  const baseline = simulatePortfolio(
    activeDebts,
    0,
    "AVALANCHE",
    baseCurrency,
    usdToInrRate
  );

  const buildResult = (strategy: "AVALANCHE" | "SNOWBALL"): PayoffStrategyResult => {
    const sim = simulatePortfolio(
      activeDebts,
      Math.max(0, extraMonthlyBudget),
      strategy,
      baseCurrency,
      usdToInrRate
    );
    const ordered = activeDebts
      .map((d) => ({
        id: d.id,
        platformName: d.platformName,
        remainingInBase: convertToBase(
          d.remainingBalance,
          d.currency,
          baseCurrency,
          usdToInrRate
        ),
        interestRate: d.interestRate,
        monthlyEmiInBase: Math.round(toMonthlyEmiInBase(d, baseCurrency, usdToInrRate)),
      }))
      .sort((a, b) =>
        strategy === "AVALANCHE"
          ? b.interestRate - a.interestRate
          : a.remainingInBase - b.remainingInBase
      );

    return {
      strategy,
      baselineMonths: baseline.months,
      acceleratedMonths: sim.months,
      monthsSaved: Math.max(0, baseline.months - sim.months),
      baselineInterest: baseline.totalInterest,
      acceleratedInterest: sim.totalInterest,
      interestSaved: Math.max(0, baseline.totalInterest - sim.totalInterest),
      targetOrder: ordered,
    };
  };

  return {
    avalanche: buildResult("AVALANCHE"),
    snowball: buildResult("SNOWBALL"),
  };
}
