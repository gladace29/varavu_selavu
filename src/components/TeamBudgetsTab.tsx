"use client";

import React, { useState } from "react";
import { UserPlus, Building2, Layers, DollarSign, Shield } from "lucide-react";
import { DashboardData } from "@/types/spend";
import { formatMoney, canManageCompany } from "@/lib/finance";
import { apiRequest } from "@/lib/apiClient";
import {
  Card,
  SectionHeader,
  Input,
  Select,
  Button,
  AlertBanner,
} from "./ui/Primitives";
import { RoleBadge } from "./ui/Badges";
import { ProgressBar } from "./ui/ProgressBar";

interface TeamBudgetsTabProps {
  data: DashboardData;
  onRefresh: () => void;
  onNotify: (msg: string, tone?: "success" | "error") => void;
}

export default function TeamBudgetsTab({
  data,
  onRefresh,
  onNotify,
}: TeamBudgetsTabProps) {
  const canManage = canManageCompany(data.currentUser.role);
  const curr = data.company.baseCurrency;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<
    "DIRECTOR" | "FINANCE" | "EMPLOYEE" | "FOUNDER"
  >("DIRECTOR");
  const [title, setTitle] = useState("Director");
  const [department, setDepartment] = useState("Engineering & Cloud");
  const [limit, setLimit] = useState("300000");
  const [userMsg, setUserMsg] = useState("");
  const [userTone, setUserTone] = useState<"success" | "error">("success");

  const [deptName, setDeptName] = useState("");
  const [deptLimit, setDeptLimit] = useState("");

  const [cashBalance, setCashBalance] = useState(
    String(data.company.cashBalance)
  );
  const [monthlyRevenue, setMonthlyRevenue] = useState(
    String(data.company.monthlyRevenue)
  );
  const [baseCurrency, setBaseCurrency] = useState<"INR" | "USD">(
    data.company.baseCurrency
  );
  const [gstNumber, setGstNumber] = useState(data.company.gstNumber || "");
  const [inflowDesc, setInflowDesc] = useState("");
  const [inflowAmt, setInflowAmt] = useState("");
  const [inflowType, setInflowType] = useState<"REVENUE" | "FUNDING">(
    "REVENUE"
  );

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserMsg("");
    try {
      const out = await apiRequest<{ user: { name: string; role: string } }>(
        "/api/team",
        {
          method: "POST",
          body: {
            name,
            email,
            role,
            title,
            department,
            monthlySpendLimit: limit ? Number(limit) : null,
          },
        }
      );
      setName("");
      setEmail("");
      setUserTone("success");
      setUserMsg(`Added ${out.user.name} as ${out.user.role}`);
      onNotify(`Added ${out.user.name} to company account`);
      onRefresh();
    } catch (err) {
      setUserTone("error");
      setUserMsg(err instanceof Error ? err.message : "Failed to add member");
    }
  };

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/budgets", {
        method: "POST",
        body: { name: deptName, monthlyLimit: Number(deptLimit) },
      });
      setDeptName("");
      setDeptLimit("");
      onNotify("Department budget added");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", "error");
    }
  };

  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/company", {
        method: "PATCH",
        body: {
          cashBalance: Number(cashBalance),
          monthlyRevenue: Number(monthlyRevenue),
          baseCurrency,
          gstNumber,
        },
      });
      onNotify("Company financial settings saved");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", "error");
    }
  };

  const handleAddInflow = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/company", {
        method: "POST",
        body: {
          type: inflowType,
          description: inflowDesc,
          amount: Number(inflowAmt),
          currency: curr,
        },
      });
      setInflowDesc("");
      setInflowAmt("");
      onNotify("Cash inflow recorded & balance updated");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <SectionHeader
            title="Company Directors & Authorized Users"
            subtitle="Directors can log expenses from Company Money or Out-of-Pocket and approve team spend"
            icon={<Shield className="w-4 h-4 text-emerald-600" />}
          />

          <div className="space-y-3">
            {data.directorSpendSummary.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {u.name}
                    </span>
                    <RoleBadge role={u.role} />
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {u.title} · {u.department} · {u.email}
                  </div>
                </div>

                <div className="text-right tabular-nums text-xs">
                  <div className="text-slate-600">
                    30d Spend:{" "}
                    <span className="font-semibold text-slate-900">
                      {formatMoney(u.total30d ?? 0, curr)}
                    </span>
                  </div>
                  <div className="text-amber-700 font-medium">
                    Reimbursable Owed:{" "}
                    {formatMoney(u.reimbursableOwed ?? 0, curr)}
                  </div>
                  {u.monthlySpendLimit && (
                    <div className="text-[11px] text-slate-400">
                      Limit: {formatMoney(u.monthlySpendLimit, curr)}/mo
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Add Director or Team Member"
            icon={<UserPlus className="w-4 h-4 text-emerald-600" />}
          />
          {!canManage ? (
            <p className="text-xs text-slate-500">
              Only Founders or Finance leads can add new users to the company
              account.
            </p>
          ) : (
            <form onSubmit={handleAddUser} className="space-y-3">
              <AlertBanner message={userMsg} tone={userTone} />
              <Input
                type="text"
                required
                placeholder="Full Name (e.g. Vikram Rao)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                type="email"
                required
                placeholder="Work Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as
                        | "DIRECTOR"
                        | "FINANCE"
                        | "EMPLOYEE"
                        | "FOUNDER"
                    )
                  }
                >
                  <option value="DIRECTOR">DIRECTOR</option>
                  <option value="FINANCE">FINANCE</option>
                  <option value="EMPLOYEE">EMPLOYEE</option>
                  <option value="FOUNDER">FOUNDER</option>
                </Select>
                <Input
                  type="text"
                  placeholder="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="text"
                  placeholder="Department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
                <Input
                  type="number"
                  placeholder={`Monthly Limit (${curr})`}
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full">
                Add to Company Account
              </Button>
              <p className="text-[11px] text-slate-400">
                Default password for new members: <code>password123</code>
              </p>
            </form>
          )}
        </Card>
      </div>

      <Card>
        <SectionHeader
          title="Department & Cost-Center Budgets (30d)"
          subtitle="Real-time budget vs. actuals with threshold alerts"
          icon={<Layers className="w-4 h-4 text-indigo-600" />}
          action={
            canManage ? (
              <form
                onSubmit={handleAddBudget}
                className="flex flex-wrap items-center gap-2 w-full sm:w-auto"
              >
                <Input
                  type="text"
                  required
                  placeholder="New Dept (e.g. AI R&D)"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="w-full sm:w-40 py-1.5"
                />
                <Input
                  type="number"
                  required
                  placeholder={`Limit (${curr})`}
                  value={deptLimit}
                  onChange={(e) => setDeptLimit(e.target.value)}
                  className="w-full sm:w-32 py-1.5"
                />
                <Button type="submit" variant="indigo" className="w-full sm:w-auto py-1.5">
                  + Add Budget
                </Button>
              </form>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.budgets.map((b) => {
            const tone = b.isOverBudget
              ? "rose"
              : b.isOverThreshold
              ? "amber"
              : "emerald";
            return (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2"
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-900">
                    {b.name}
                  </span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      b.isOverBudget
                        ? "text-rose-600"
                        : b.isOverThreshold
                        ? "text-amber-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {Math.round(b.utilization * 100)}% used
                  </span>
                </div>
                <ProgressBar percent={b.utilization * 100} tone={tone} />
                <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                  <span>Spent: {formatMoney(b.spent, curr)}</span>
                  <span>Limit: {formatMoney(b.monthlyLimit, curr)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <form onSubmit={handleUpdateCompany} className="space-y-3">
              <SectionHeader
                title="Company Financial Settings"
                icon={<Building2 className="w-4 h-4 text-emerald-600" />}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Cash Balance ({curr})
                  </label>
                  <Input
                    type="number"
                    value={cashBalance}
                    onChange={(e) => setCashBalance(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Monthly Revenue / MRR ({curr})
                  </label>
                  <Input
                    type="number"
                    value={monthlyRevenue}
                    onChange={(e) => setMonthlyRevenue(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Base Currency
                  </label>
                  <Select
                    value={baseCurrency}
                    onChange={(e) =>
                      setBaseCurrency(e.target.value as "INR" | "USD")
                    }
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Company GSTIN / Tax ID
                  </label>
                  <Input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit">Save Financial Settings</Button>
            </form>
          </Card>

          <Card>
            <form onSubmit={handleAddInflow} className="space-y-3">
              <SectionHeader
                title="Record Cash Inflow (Funding / Revenue)"
                subtitle="Adds directly to your Company Cash Balance and updates Runway."
                icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Select
                  value={inflowType}
                  onChange={(e) =>
                    setInflowType(e.target.value as "REVENUE" | "FUNDING")
                  }
                >
                  <option value="REVENUE">Revenue</option>
                  <option value="FUNDING">Funding / Equity</option>
                </Select>
                <Input
                  type="number"
                  required
                  placeholder={`Amount (${curr})`}
                  value={inflowAmt}
                  onChange={(e) => setInflowAmt(e.target.value)}
                />
                <Input
                  type="text"
                  required
                  placeholder="Description"
                  value={inflowDesc}
                  onChange={(e) => setInflowDesc(e.target.value)}
                />
              </div>
              <Button type="submit" variant="indigo">
                Record Cash Inflow
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
