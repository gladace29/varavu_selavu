"use client";

import React, { useState } from "react";
import {
  TrendingDown,
  Flame,
  Clock,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  ShieldAlert,
  FileWarning,
  BadgeIndianRupee,
} from "lucide-react";
import { DashboardData } from "@/types/spend";
import { formatMoney } from "@/lib/finance";
import { Card, SectionHeader } from "./ui/Primitives";
import { KpiCard } from "./ui/KpiCard";
import { ProgressBar } from "./ui/ProgressBar";
import { RoleBadge } from "./ui/Badges";

interface OverviewTabProps {
  data: DashboardData;
  onNavigate: (tab: "overview" | "expenses" | "team" | "saas") => void;
}

export default function OverviewTab({ data, onNavigate }: OverviewTabProps) {
  const {
    company,
    metrics,
    monthlyTrend,
    categoryBreakdown,
    directorSpendSummary,
    expenses,
    auditLogs,
  } = data;
  const curr = company.baseCurrency;

  // Interactive "What-If" Runway Simulator state
  const [extraMonthlyBurn, setExtraMonthlyBurn] = useState(0);
  const [mrrGrowthPct, setMrrGrowthPct] = useState(0);

  const simulatedRevenue = Math.round(
    company.monthlyRevenue * (1 + mrrGrowthPct / 100)
  );
  const simulatedGrossBurn = Math.max(
    0,
    metrics.grossBurnMonthly + extraMonthlyBurn
  );
  const simulatedNetBurn = simulatedGrossBurn - simulatedRevenue;
  const simulatedRunway =
    simulatedNetBurn > 0
      ? Math.round((company.cashBalance / simulatedNetBurn) * 10) / 10
      : 999;

  const maxTrend = Math.max(
    1,
    ...monthlyTrend.map((m) => m.burn),
    company.monthlyRevenue
  );

  const flaggedExpenses = expenses.filter(
    (e) => (e.isAnomalyFlag || e.isDuplicateFlag) && e.status !== "REJECTED"
  );

  const stepAmount = curr === "USD" ? 500 : 50000;
  const maxSliderBurn = curr === "USD" ? 15000 : 1200000;

  return (
    <div className="space-y-6">
      {/* Top 4 Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Company Cash Balance"
          value={formatMoney(company.cashBalance, curr)}
          subtext={`MRR: ${formatMoney(company.monthlyRevenue, curr)}`}
          rightBadge={<span className="text-emerald-400">Live</span>}
          icon={<BadgeIndianRupee className="w-4 h-4 text-emerald-400" />}
        />

        <KpiCard
          label="Monthly Net Burn (30d)"
          value={
            metrics.netBurnMonthly <= 0
              ? `+${formatMoney(Math.abs(metrics.netBurnMonthly), curr)} (Profitable)`
              : formatMoney(metrics.netBurnMonthly, curr)
          }
          subtext={`Gross Burn: ${formatMoney(metrics.grossBurnMonthly, curr)}`}
          icon={<Flame className="w-4 h-4 text-rose-400" />}
        />

        <KpiCard
          label="Estimated Runway"
          value={
            metrics.runwayMonths >= 999
              ? "Cash-Flow Positive"
              : `${metrics.runwayMonths} Months`
          }
          subtext={
            metrics.runwayMonths < 6
              ? "Critical: < 6 months runway"
              : metrics.runwayMonths < 12
              ? "Healthy: 6–12 months"
              : "Strong: 12+ months"
          }
          icon={<Clock className="w-4 h-4 text-indigo-400" />}
        />

        <KpiCard
          label="Owed to Directors (Reimbursable)"
          value={formatMoney(metrics.reimbursablePendingTotal, curr)}
          valueClassName="text-amber-300"
          subtext={`Company Money (30d): ${formatMoney(metrics.companyMoneyTotal30d, curr)}`}
          icon={<Wallet className="w-4 h-4 text-amber-400" />}
        />
      </div>

      {/* Compliance & Risk Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">
                GST Input Tax Credit (30d)
              </div>
              <div className="text-sm font-semibold text-white tabular-nums">
                {formatMoney(metrics.gstInputCredit30d, curr)}
              </div>
            </div>
          </div>
          <span className="text-[11px] text-emerald-400 font-medium">
            Claimable
          </span>
        </div>

        <button
          onClick={() => onNavigate("expenses")}
          className="bg-slate-900/60 border border-slate-800 hover:border-amber-500/40 rounded-xl px-4 py-3 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <FileWarning className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">
                Pending Approvals &amp; Missing Receipts
              </div>
              <div className="text-sm font-semibold text-white tabular-nums">
                {metrics.pendingApprovalsCount} pending ·{" "}
                {metrics.missingReceiptsCount} no receipt
              </div>
            </div>
          </div>
          <span className="text-[11px] text-amber-400 font-medium">
            Review →
          </span>
        </button>

        <button
          onClick={() => onNavigate("expenses")}
          className="bg-slate-900/60 border border-slate-800 hover:border-rose-500/40 rounded-xl px-4 py-3 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">
                Anomaly &amp; Duplicate Alerts
              </div>
              <div className="text-sm font-semibold text-white tabular-nums">
                {metrics.flaggedAnomaliesCount} flagged transactions
              </div>
            </div>
          </div>
          <span className="text-[11px] text-rose-400 font-medium">
            Inspect →
          </span>
        </button>
      </div>

      {/* Main Grid: Burn Chart + What-If Runway Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <SectionHeader
            title="Monthly Burn: Company Money vs. Out-of-Pocket"
            subtitle="4-month spend velocity compared against monthly revenue"
            action={
              <div className="flex items-center gap-4 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                  Company Money
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />
                  Reimbursable
                </span>
              </div>
            }
          />

          <div className="grid grid-cols-4 gap-4 items-end h-52 pt-4">
            {monthlyTrend.map((m) => {
              const companyPct = Math.round((m.companyMoney / maxTrend) * 100);
              const reimbPct = Math.round((m.reimbursable / maxTrend) * 100);
              return (
                <div
                  key={m.label}
                  className="flex flex-col items-center h-full justify-end"
                >
                  <div className="text-[11px] font-medium text-slate-300 mb-2 tabular-nums">
                    {formatMoney(m.burn, curr)}
                  </div>
                  <div className="w-full max-w-[64px] bg-slate-900 rounded-t-lg h-36 flex flex-col justify-end overflow-hidden border border-slate-800/70">
                    {reimbPct > 0 && (
                      <div
                        style={{ height: `${Math.max(4, reimbPct)}%` }}
                        className="w-full bg-amber-400/90 transition-all"
                        title={`Reimbursable: ${formatMoney(m.reimbursable, curr)}`}
                      />
                    )}
                    {companyPct > 0 && (
                      <div
                        style={{ height: `${Math.max(4, companyPct)}%` }}
                        className="w-full bg-emerald-500/90 transition-all"
                        title={`Company Money: ${formatMoney(m.companyMoney, curr)}`}
                      />
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-2 font-medium">
                    {m.label}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* What-If Runway Simulator */}
        <Card className="border-indigo-500/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sliders className="w-4 h-4" />
              What-If Runway Simulator
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Model new hires, ad spend, or MRR growth before committing cash.
            </p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">Monthly Spend Change</span>
                  <span className="font-semibold text-white tabular-nums">
                    {extraMonthlyBurn >= 0 ? "+" : ""}
                    {formatMoney(extraMonthlyBurn, curr)}/mo
                  </span>
                </div>
                <input
                  type="range"
                  min={-maxSliderBurn / 2}
                  max={maxSliderBurn}
                  step={stepAmount}
                  value={extraMonthlyBurn}
                  onChange={(e) => setExtraMonthlyBurn(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">MRR / Revenue Change</span>
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    {mrrGrowthPct >= 0 ? "+" : ""}
                    {mrrGrowthPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={150}
                  step={5}
                  value={mrrGrowthPct}
                  onChange={(e) => setMrrGrowthPct(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Simulated Net Burn</span>
              <span className="font-semibold text-white tabular-nums">
                {simulatedNetBurn <= 0
                  ? `+${formatMoney(Math.abs(simulatedNetBurn), curr)} surplus`
                  : `${formatMoney(simulatedNetBurn, curr)}/mo`}
              </span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-slate-400">Projected Runway</span>
              <span
                className={`text-xl font-bold tabular-nums ${
                  simulatedRunway >= 999
                    ? "text-emerald-400"
                    : simulatedRunway < 6
                    ? "text-rose-400"
                    : "text-indigo-300"
                }`}
              >
                {simulatedRunway >= 999 ? "Infinite ∞" : `${simulatedRunway} mo`}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Director Spend Accountability + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <SectionHeader
            title="Director & Team Spend Accountability (30d)"
            subtitle="Tracks who spent Company Money vs. Out-of-Pocket owed back"
            action={
              <button
                onClick={() => onNavigate("team")}
                className="text-xs text-emerald-400 hover:underline"
              >
                Manage Team →
              </button>
            }
          />

          <div className="space-y-3">
            {directorSpendSummary.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-900/60 border border-slate-800/70"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">
                      {u.name}
                    </span>
                    <RoleBadge role={u.role} />
                  </div>
                  <div className="text-xs text-slate-400">{u.title}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-xs text-emerald-400 font-medium">
                    Co. Money: {formatMoney(u.companyMoneySpent ?? 0, curr)}
                  </div>
                  <div className="text-xs text-amber-400">
                    Owed: {formatMoney(u.reimbursableOwed ?? 0, curr)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <SectionHeader title="30-Day Spend by Category" />
            <div className="space-y-3">
              {categoryBreakdown.slice(0, 5).map((c) => {
                const pct =
                  metrics.grossBurnMonthly > 0
                    ? Math.round((c.amount / metrics.grossBurnMonthly) * 100)
                    : 0;
                return (
                  <div key={c.category}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">{c.category}</span>
                      <span className="text-slate-200 font-medium tabular-nums">
                        {formatMoney(c.amount, curr)} ({pct}%)
                      </span>
                    </div>
                    <ProgressBar percent={pct} heightClass="h-1.5" />
                  </div>
                );
              })}
            </div>
          </Card>

          {flaggedExpenses.length > 0 && (
            <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-2">
                <AlertTriangle className="w-4 h-4" />
                Active Spend Anomalies ({flaggedExpenses.length})
              </div>
              <div className="space-y-2">
                {flaggedExpenses.slice(0, 3).map((e) => (
                  <div
                    key={e.id}
                    className="text-xs bg-slate-950/60 border border-rose-500/20 rounded-lg p-2.5 flex justify-between items-center"
                  >
                    <div>
                      <span className="font-semibold text-white">
                        {e.vendor}
                      </span>{" "}
                      <span className="text-rose-300">— {e.anomalyReason}</span>
                    </div>
                    <span className="font-semibold text-white tabular-nums">
                      {formatMoney(e.amountInBase, curr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Audit Trail */}
      <Card>
        <SectionHeader
          title="Company Audit Trail"
          icon={<TrendingDown className="w-4 h-4 text-slate-400" />}
        />
        <div className="divide-y divide-slate-800/70">
          {auditLogs.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="py-2 flex items-center justify-between text-xs gap-4"
            >
              <div className="text-slate-300">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 mr-2">
                  {log.action}
                </span>
                {log.details}
              </div>
              <span className="text-slate-500 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
