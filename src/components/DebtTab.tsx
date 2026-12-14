"use client";

import React, { useState } from "react";
import {
  Landmark,
  CalendarClock,
  Plus,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Banknote,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
  TrendingDown,
  Eye,
} from "lucide-react";
import { DashboardData, DebtItem } from "@/types/spend";
import { formatMoney, canManageCompany } from "@/lib/finance";
import { buildRepaymentFlow, computePayoffStrategies } from "@/lib/debtMath";
import { apiRequest } from "@/lib/apiClient";
import {
  Card,
  SectionHeader,
  Input,
  Select,
  Button,
  EmptyState,
} from "./ui/Primitives";
import { KpiCard } from "./ui/KpiCard";
import { ProgressBar } from "./ui/ProgressBar";

interface DebtTabProps {
  data: DashboardData;
  onRefresh: () => void;
  onNotify: (msg: string, tone?: "success" | "error") => void;
}

const LOAN_TYPE_LABELS: Record<DebtItem["loanType"], string> = {
  TERM_LOAN: "Term Loan",
  CREDIT_LINE: "Credit Line",
  REVENUE_BASED: "Revenue-Based",
  VENTURE_DEBT: "Venture Debt",
  BNPL: "Corporate BNPL",
  OTHER: "Other",
};

const STATUS_BADGE: Record<DebtItem["status"], string> = {
  ACTIVE: "bg-amber-50 text-amber-700 border-amber-200",
  PAUSED: "bg-slate-100 text-slate-600 border-slate-200",
  PAID_OFF: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

function formatDurationLeft(endDateStr: string, status: string): string {
  if (status === "PAID_OFF") return "Paid off";
  const now = new Date();
  const end = new Date(endDateStr);
  const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `Matured ${Math.abs(diffDays)}d ago`;
  if (diffDays === 0) return "Matures today";
  if (diffDays < 30) return `${diffDays}d left`;
  const months = Math.round((diffDays / 30.4) * 10) / 10;
  return `${months} mo left`;
}

export default function DebtTab({ data, onRefresh, onNotify }: DebtTabProps) {
  const curr = data.company.baseCurrency;
  const canManage = canManageCompany(data.currentUser.role);
  const debts = data.debts ?? [];
  const activeDebtPlatforms = data.metrics.activeDebtPlatforms ?? 0;
  const totalDebtRemaining = data.metrics.totalDebtRemaining ?? 0;
  const monthlyDebtService = data.metrics.monthlyDebtService ?? 0;
  const nextDebtDueDate = data.metrics.nextDebtDueDate ?? null;

  const todayIso = new Date().toISOString().slice(0, 10);
  const oneYearIso = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const nextMonthIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  // Add debt form state
  const [platformName, setPlatformName] = useState("");
  const [loanType, setLoanType] = useState<DebtItem["loanType"]>("TERM_LOAN");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [remainingBalance, setRemainingBalance] = useState("");
  const [debtCurrency, setDebtCurrency] = useState<"INR" | "USD">(curr);
  const [interestRate, setInterestRate] = useState("14");
  const [monthlyEmi, setMonthlyEmi] = useState("");
  const [repaymentFrequency, setRepaymentFrequency] =
    useState<DebtItem["repaymentFrequency"]>("MONTHLY");
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(oneYearIso);
  const [nextDueDate, setNextDueDate] = useState(nextMonthIso);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Per-debt repayment / history UI state
  const [repayDebtId, setRepayDebtId] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState("");
  const [repayPrincipal, setRepayPrincipal] = useState("");
  const [repayInterest, setRepayInterest] = useState("");
  const [repayDate, setRepayDate] = useState(todayIso);
  const [repayNotes, setRepayNotes] = useState("");
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [expandedFlowId, setExpandedFlowId] = useState<string | null>(null);
  const [extraMonthlyPay, setExtraMonthlyPay] = useState<number>(
    curr === "USD" ? 500 : 25000
  );
  const [strategy, setStrategy] = useState<"AVALANCHE" | "SNOWBALL">("AVALANCHE");
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeDebts = debts.filter((d) => d.status === "ACTIVE" && d.remainingBalance > 0);
  const payoffComparison = computePayoffStrategies(
    debts,
    extraMonthlyPay,
    curr,
    data.company.exchangeRateUsdToInr
  );
  const activePlan =
    strategy === "AVALANCHE" ? payoffComparison.avalanche : payoffComparison.snowball;
  const maxExtraSlider = curr === "USD" ? 10000 : 500000;
  const stepExtraSlider = curr === "USD" ? 100 : 5000;

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/api/debts", {
        method: "POST",
        body: {
          platformName,
          loanType,
          principalAmount: Number(principalAmount),
          remainingBalance: remainingBalance ? Number(remainingBalance) : undefined,
          currency: debtCurrency,
          interestRate: Number(interestRate) || 0,
          monthlyEmi: Number(monthlyEmi),
          repaymentFrequency,
          startDate,
          endDate,
          nextDueDate,
          notes,
        },
      });
      setPlatformName("");
      setPrincipalAmount("");
      setRemainingBalance("");
      setMonthlyEmi("");
      setNotes("");
      onNotify("Debt facility added");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to add debt", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openRepayForm = (debt: DebtItem) => {
    if (repayDebtId === debt.id) {
      setRepayDebtId(null);
      return;
    }
    setRepayDebtId(debt.id);
    setRepayAmount(String(debt.monthlyEmi || debt.remainingBalance));
    setRepayPrincipal(String(debt.monthlyEmi || debt.remainingBalance));
    setRepayInterest("0");
    setRepayDate(todayIso);
    setRepayNotes("");
  };

  const handleRepay = async (e: React.FormEvent, debtId: string) => {
    e.preventDefault();
    setBusyId(debtId);
    try {
      await apiRequest(`/api/debts/${debtId}`, {
        method: "PATCH",
        body: {
          action: "REPAY",
          amount: Number(repayAmount),
          principalPaid: repayPrincipal ? Number(repayPrincipal) : undefined,
          interestPaid: repayInterest ? Number(repayInterest) : undefined,
          paymentDate: repayDate,
          notes: repayNotes,
        },
      });
      setRepayDebtId(null);
      onNotify("Repayment logged & deducted from company cash");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Repayment failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (debt: DebtItem) => {
    const nextStatus = debt.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setBusyId(debt.id);
    try {
      await apiRequest(`/api/debts/${debt.id}`, {
        method: "PATCH",
        body: { action: "STATUS", status: nextStatus },
      });
      onNotify(`Debt marked as ${nextStatus.toLowerCase()}`);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Status update failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (debt: DebtItem) => {
    if (
      !window.confirm(
        `Delete debt record for ${debt.platformName}? This will not alter past cash balance.`
      )
    ) {
      return;
    }
    setBusyId(debt.id);
    try {
      await apiRequest(`/api/debts/${debt.id}`, { method: "DELETE" });
      onNotify("Debt facility deleted");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Debt KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Active Debt Platforms"
          value={String(activeDebtPlatforms)}
          subtext={`${debts.length} total ${
            debts.length === 1 ? "facility" : "facilities"
          } tracked`}
          icon={<Layers className="w-4 h-4 text-indigo-600" />}
        />
        <KpiCard
          label="Total Debt Remaining"
          value={formatMoney(totalDebtRemaining, curr)}
          subtext="Outstanding principal balance"
          icon={<Landmark className="w-4 h-4 text-rose-500" />}
        />
        <KpiCard
          label="Monthly Debt Service"
          value={formatMoney(monthlyDebtService, curr)}
          subtext="Included in monthly burn & runway"
          icon={<Banknote className="w-4 h-4 text-amber-600" />}
        />
        <KpiCard
          label="Next Payment Due"
          value={
            nextDebtDueDate
              ? new Date(nextDebtDueDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "No active dues"
          }
          subtext={
            nextDebtDueDate
              ? "Earliest active installment"
              : "All facilities settled or paused"
          }
          icon={<CalendarClock className="w-4 h-4 text-emerald-600" />}
        />
      </div>

      {/* Unified Visibility Banner for Founder & Directors */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-900">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            <strong>Unified Debt Ledger:</strong> All active loans, payment flows, remaining balances, and payoff steps are visible to the{" "}
            <strong>Founder</strong>, <strong>Directors</strong>, and <strong>Finance</strong> team in one place.
          </span>
        </div>
        <span className="text-[11px] text-indigo-700 font-medium">
          Viewing as {data.currentUser.name} ({data.currentUser.role})
        </span>
      </div>

      {/* Steps to Close Debt Faster (Payoff Accelerator) */}
      {activeDebts.length > 0 && (
        <Card>
          <SectionHeader
            title="Payoff Accelerator & Steps to Close Faster"
            subtitle="Simulate extra monthly payments and follow a prioritized payoff sequence"
            icon={<Zap className="w-4 h-4 text-amber-500" />}
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Controls & Impact */}
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStrategy("AVALANCHE")}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                    strategy === "AVALANCHE"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Avalanche (Lowest Interest)
                </button>
                <button
                  type="button"
                  onClick={() => setStrategy("SNOWBALL")}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                    strategy === "SNOWBALL"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Snowball (Quickest Wins)
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium">
                    Extra Monthly Payment
                  </span>
                  <span className="font-bold text-indigo-700">
                    +{formatMoney(extraMonthlyPay, curr)} / mo
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={maxExtraSlider}
                  step={stepExtraSlider}
                  value={extraMonthlyPay}
                  onChange={(e) => setExtraMonthlyPay(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Current Payoff</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">
                    {activePlan.baselineMonths} months
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Est. interest: {formatMoney(activePlan.baselineInterest, curr)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Accelerated Payoff
                  </div>
                  <div className="text-sm font-bold text-emerald-800 mt-0.5">
                    {activePlan.acceleratedMonths} months
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Save {activePlan.monthsSaved} mo ·{" "}
                    {formatMoney(activePlan.interestSaved, curr)} interest
                  </div>
                </div>
              </div>
            </div>

            {/* Actionable Steps to Close Faster */}
            <div className="lg:col-span-2 bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <TrendingDown className="w-4 h-4 text-emerald-600" />
                Recommended Steps to Close Your Loans Faster
              </div>
              <ol className="space-y-2 text-xs text-slate-700 list-decimal list-inside">
                {activePlan.targetOrder[0] && (
                  <li>
                    <strong>Focus extra cash on {activePlan.targetOrder[0].platformName}</strong>{" "}
                    ({activePlan.targetOrder[0].interestRate}% p.a.,{" "}
                    {formatMoney(activePlan.targetOrder[0].remainingInBase, curr)} remaining)
                    {strategy === "AVALANCHE"
                      ? " — it carries the highest interest rate, so paying it down first maximizes interest savings."
                      : " — it has the smallest remaining balance, so closing it first frees up cashflow fastest."}
                  </li>
                )}
                {activePlan.targetOrder.length > 1 && (
                  <li>
                    <strong>Roll over freed EMIs automatically:</strong> Once{" "}
                    <strong>{activePlan.targetOrder[0].platformName}</strong> is closed, redirect its{" "}
                    <strong>
                      {formatMoney(activePlan.targetOrder[0].monthlyEmiInBase, curr)}/mo
                    </strong>{" "}
                    EMI into{" "}
                    <strong>{activePlan.targetOrder[1].platformName}</strong> without increasing total monthly cash outflow.
                  </li>
                )}
                <li>
                  <strong>Make principal-only prepayments early:</strong> Direct{" "}
                  {extraMonthlyPay > 0
                    ? `${formatMoney(extraMonthlyPay, curr)}/mo extra`
                    : "surplus revenue or 1 extra EMI per year"}{" "}
                  specifically toward principal to cut compounding interest and close{" "}
                  {activePlan.monthsSaved > 0
                    ? `${activePlan.monthsSaved} months sooner`
                    : "ahead of maturity"}
                  .
                </li>
                {activeDebts.some((d) => d.interestRate >= 14) && (
                  <li>
                    <strong>Refinance high-interest credit ({">"}14% APR):</strong>{" "}
                    Review{" "}
                    {activeDebts
                      .filter((d) => d.interestRate >= 14)
                      .map((d) => d.platformName)
                      .join(", ")}{" "}
                    for lower-rate term consolidation or early-closure discounts.
                  </li>
                )}
              </ol>

              {/* Priority Order Pills */}
              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 mr-1">Payoff order:</span>
                {activePlan.targetOrder.map((item, idx) => (
                  <span
                    key={item.id}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium"
                  >
                    {idx + 1}. {item.platformName} ({item.interestRate}%)
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Debt Facility Form */}
        <Card>
          <SectionHeader
            title="Add Debt / Loan Facility"
            subtitle="Track lender platform, EMI, interest & maturity"
            icon={<Plus className="w-4 h-4 text-indigo-600" />}
          />

          {!canManage ? (
            <p className="text-xs text-slate-500 py-4">
              Only Founder or Finance roles can add or modify debt facilities.
            </p>
          ) : (
            <form onSubmit={handleAddDebt} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Platform / Lender Name
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. RazorpayX Capital, HDFC Bank, Stride"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Loan Type
                  </label>
                  <Select
                    value={loanType}
                    onChange={(e) =>
                      setLoanType(e.target.value as DebtItem["loanType"])
                    }
                  >
                    <option value="TERM_LOAN">Term Loan</option>
                    <option value="CREDIT_LINE">Credit Line</option>
                    <option value="REVENUE_BASED">Revenue-Based</option>
                    <option value="VENTURE_DEBT">Venture Debt</option>
                    <option value="BNPL">Corporate BNPL</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Currency
                  </label>
                  <Select
                    value={debtCurrency}
                    onChange={(e) =>
                      setDebtCurrency(e.target.value as "INR" | "USD")
                    }
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Principal Amount
                  </label>
                  <Input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="1000000"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Remaining Balance
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Defaults to principal"
                    value={remainingBalance}
                    onChange={(e) => setRemainingBalance(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    EMI / Payment
                  </label>
                  <Input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="90000"
                    value={monthlyEmi}
                    onChange={(e) => setMonthlyEmi(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Frequency
                  </label>
                  <Select
                    value={repaymentFrequency}
                    onChange={(e) =>
                      setRepaymentFrequency(
                        e.target.value as DebtItem["repaymentFrequency"]
                      )
                    }
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="QUARTERLY">Quarterly</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Interest %
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={interestRate}
                    onChange={(e) => setInterestRate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    End / Maturity
                  </label>
                  <Input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Next Due
                  </label>
                  <Input
                    type="date"
                    required
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Notes (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="Account ref, collateral, or terms"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? "Adding..." : "Add Debt Facility"}
              </Button>
            </form>
          )}
        </Card>

        {/* Debt Facilities List */}
        <Card className="lg:col-span-2">
          <SectionHeader
            title="Debt Facilities & Repayment Schedule"
            subtitle="Balances, maturity dates, EMIs, and logged repayments"
            icon={<Landmark className="w-4 h-4 text-rose-500" />}
          />

          {debts.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6 text-emerald-500" />}
              title="No debt facilities recorded"
              description="Add loans, credit lines, or revenue-based financing on the left to track maturity dates, EMIs, and runway impact."
            />
          ) : (
            <div className="space-y-4">
              {debts.map((debt) => {
                const paidAmount = Math.max(
                  0,
                  debt.principalAmount - debt.remainingBalance
                );
                const paidRatio =
                  debt.principalAmount > 0
                    ? paidAmount / debt.principalAmount
                    : 0;
                const isHistoryOpen = expandedHistoryId === debt.id;
                const isFlowOpen = expandedFlowId === debt.id;
                const isRepaying = repayDebtId === debt.id;
                const flow = isFlowOpen ? buildRepaymentFlow(debt) : null;

                return (
                  <div
                    key={debt.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {debt.platformName}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                            {LOAN_TYPE_LABELS[debt.loanType] ?? debt.loanType}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${
                              STATUS_BADGE[debt.status]
                            }`}
                          >
                            {debt.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          <span>
                            EMI:{" "}
                            <strong className="text-slate-700">
                              {formatMoney(debt.monthlyEmi, debt.currency)}
                            </strong>{" "}
                            / {debt.repaymentFrequency.toLowerCase()}
                          </span>
                          <span>Interest: {debt.interestRate}% p.a.</span>
                          <span>
                            Term:{" "}
                            {new Date(debt.startDate).toLocaleDateString("en-IN", {
                              month: "short",
                              year: "2-digit",
                            })}{" "}
                            →{" "}
                            {new Date(debt.endDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            ({formatDurationLeft(debt.endDate, debt.status)})
                          </span>
                        </div>
                        {debt.notes && (
                          <p className="text-xs text-slate-500 mt-1">
                            {debt.notes}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900">
                          {formatMoney(debt.remainingBalance, debt.currency)}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            left of {formatMoney(debt.principalAmount, debt.currency)}
                          </span>
                        </div>
                        {debt.status !== "PAID_OFF" && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Next due:{" "}
                            {new Date(debt.nextDueDate).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <ProgressBar percent={paidRatio * 100} tone="emerald" />
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>
                          {Math.round(paidRatio * 100)}% repaid (
                          {formatMoney(paidAmount, debt.currency)})
                        </span>
                        <span>{debt.repayments.length} repayments logged</span>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFlowId(isFlowOpen ? null : debt.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          {isFlowOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          Flow of Pay Schedule
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryId(isHistoryOpen ? null : debt.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          {isHistoryOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          Repayment History ({debt.repayments.length})
                        </button>
                      </div>

                      {canManage && (
                        <div className="flex flex-wrap items-center gap-2">
                          {debt.status !== "PAID_OFF" && (
                            <Button
                              variant="primary"
                              disabled={busyId === debt.id}
                              onClick={() => openRepayForm(debt)}
                              className="px-2.5 py-1.5"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              {isRepaying ? "Cancel" : "Record Payment"}
                            </Button>
                          )}
                          {debt.status !== "PAID_OFF" && (
                            <Button
                              variant="outline"
                              disabled={busyId === debt.id}
                              onClick={() => handleToggleStatus(debt)}
                              className="px-2.5 py-1.5"
                            >
                              {debt.status === "ACTIVE" ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  Resume
                                </>
                              )}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            disabled={busyId === debt.id}
                            onClick={() => handleDelete(debt)}
                            className="px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Inline Record Repayment Form */}
                    {isRepaying && canManage && (
                      <form
                        onSubmit={(e) => handleRepay(e, debt.id)}
                        className="mt-2 p-3 rounded-lg bg-white border border-indigo-200 space-y-2"
                      >
                        <div className="text-xs font-semibold text-slate-800">
                          Record Repayment for {debt.platformName} ({debt.currency})
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">
                              Total Paid
                            </label>
                            <Input
                              type="number"
                              required
                              min="0.01"
                              step="0.01"
                              value={repayAmount}
                              onChange={(e) => setRepayAmount(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">
                              Principal Paid
                            </label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={repayPrincipal}
                              onChange={(e) => setRepayPrincipal(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">
                              Interest Paid
                            </label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={repayInterest}
                              onChange={(e) => setRepayInterest(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-0.5">
                              Payment Date
                            </label>
                            <Input
                              type="date"
                              required
                              value={repayDate}
                              onChange={(e) => setRepayDate(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 items-center">
                          <Input
                            type="text"
                            placeholder="Reference / UTR / note (optional)"
                            value={repayNotes}
                            onChange={(e) => setRepayNotes(e.target.value)}
                            className="flex-1 min-w-[180px]"
                          />
                          <Button
                            type="submit"
                            disabled={busyId === debt.id}
                            className="px-3 py-1.5"
                          >
                            Confirm & Deduct Cash
                          </Button>
                        </div>
                      </form>
                    )}

                    {/* Collapsible Flow of Pay Schedule */}
                    {isFlowOpen && flow && (
                      <div className="mt-2 pt-3 border-t border-slate-200 space-y-2">
                        {debt.status === "PAID_OFF" || debt.remainingBalance <= 0 ? (
                          <p className="text-xs text-emerald-700 font-medium">
                            This facility is completely paid off.
                          </p>
                        ) : flow.isEmiInsufficient ? (
                          <p className="text-xs text-rose-600">
                            Current EMI ({formatMoney(debt.monthlyEmi, debt.currency)}) does not cover periodic interest — increase payment amount to close this debt.
                          </p>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-slate-800">
                                Projected Flow of Pay ({flow.estimatedPeriodsRemaining} installments left)
                              </span>
                              <span className="text-slate-500">
                                Est. Remaining Interest:{" "}
                                <strong className="text-slate-700">
                                  {formatMoney(flow.estimatedTotalInterest, debt.currency)}
                                </strong>
                                {flow.projectedPayoffDate && (
                                  <>
                                    {" "}
                                    · Payoff by{" "}
                                    <strong className="text-emerald-700">
                                      {new Date(flow.projectedPayoffDate).toLocaleDateString(
                                        "en-IN",
                                        { month: "short", year: "numeric" }
                                      )}
                                    </strong>
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="max-h-56 overflow-y-auto overflow-x-auto rounded-lg border border-slate-200 bg-white">
                              <table className="w-full min-w-[460px] text-left text-[11px]">
                                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                                  <tr>
                                    <th className="py-1.5 px-2.5">#</th>
                                    <th className="py-1.5 px-2.5">Due Date</th>
                                    <th className="py-1.5 px-2.5 text-right">Payment</th>
                                    <th className="py-1.5 px-2.5 text-right">Principal</th>
                                    <th className="py-1.5 px-2.5 text-right">Interest</th>
                                    <th className="py-1.5 px-2.5 text-right">Remaining</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {flow.schedule.map((row) => (
                                    <tr key={row.period} className="hover:bg-slate-50/70">
                                      <td className="py-1.5 px-2.5 text-slate-500">
                                        {row.period}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-slate-700">
                                        {new Date(row.dueDate).toLocaleDateString("en-IN", {
                                          day: "numeric",
                                          month: "short",
                                          year: "2-digit",
                                        })}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-right font-medium text-slate-800">
                                        {formatMoney(row.payment, debt.currency)}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-right text-emerald-700">
                                        {formatMoney(row.principal, debt.currency)}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-right text-amber-700">
                                        {formatMoney(row.interest, debt.currency)}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-right font-semibold text-slate-900">
                                        {formatMoney(row.remainingAfter, debt.currency)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Collapsible Repayment History */}
                    {isHistoryOpen && (
                      <div className="mt-2 pt-2 border-t border-slate-200 space-y-1.5">
                        {debt.repayments.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No repayments logged yet.
                          </p>
                        ) : (
                          debt.repayments.map((rep) => (
                            <div
                              key={rep.id}
                              className="flex flex-wrap items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-slate-100"
                            >
                              <div>
                                <span className="font-medium text-slate-800">
                                  {formatMoney(rep.amount, rep.currency)}
                                </span>
                                <span className="text-slate-500 ml-2">
                                  (Principal:{" "}
                                  {formatMoney(rep.principalPaid, rep.currency)},
                                  Interest:{" "}
                                  {formatMoney(rep.interestPaid, rep.currency)})
                                </span>
                                {rep.notes && (
                                  <span className="text-slate-400 ml-2">
                                    · {rep.notes}
                                  </span>
                                )}
                              </div>
                              <span className="text-slate-500">
                                {new Date(rep.paymentDate).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
