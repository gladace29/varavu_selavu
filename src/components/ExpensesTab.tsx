"use client";

import React, { useState } from "react";
import {
  Search,
  Download,
  Check,
  X,
  Banknote,
  AlertTriangle,
  Trash2,
  ReceiptText,
  Plus,
} from "lucide-react";
import { DashboardData } from "@/types/spend";
import { formatMoney, canApproveExpenses } from "@/lib/finance";
import { apiRequest } from "@/lib/apiClient";
import { Card, Input, Select, Button, EmptyState } from "./ui/Primitives";
import { FundingSourceBadge, StatusBadge } from "./ui/Badges";

interface ExpensesTabProps {
  data: DashboardData;
  onRefresh: () => void;
  onOpenNewExpense: () => void;
  onNotify: (msg: string, tone?: "success" | "error") => void;
}

export default function ExpensesTab({
  data,
  onRefresh,
  onOpenNewExpense,
  onNotify,
}: ExpensesTabProps) {
  const [fundingFilter, setFundingFilter] = useState<
    "ALL" | "COMPANY_MONEY" | "REIMBURSABLE"
  >("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [userFilter, setUserFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const canApprove = canApproveExpenses(data.currentUser.role);
  const baseCurr = data.company.baseCurrency;

  const filtered = data.expenses.filter((e) => {
    if (fundingFilter !== "ALL" && e.fundingSource !== fundingFilter) return false;
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
    if (userFilter !== "ALL" && e.spentByUserId !== userFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (
        !e.vendor.toLowerCase().includes(q) &&
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const handleAction = async (
    id: string,
    action: "APPROVE" | "REJECT" | "REIMBURSE" | "DISMISS_FLAG"
  ) => {
    setBusyId(id);
    try {
      await apiRequest(`/api/expenses/${id}`, {
        method: "PATCH",
        body: { action },
      });
      const label =
        action === "APPROVE"
          ? "Expense approved"
          : action === "REIMBURSE"
          ? "Reimbursement settled from company cash"
          : action === "REJECT"
          ? "Expense rejected"
          : "Anomaly flag dismissed";
      onNotify(label);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this expense? This will also adjust company cash if already approved.")) {
      return;
    }
    setBusyId(id);
    try {
      await apiRequest(`/api/expenses/${id}`, { method: "DELETE" });
      onNotify("Expense deleted");
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Date",
      "Vendor",
      "Description",
      "Spent By",
      "Role",
      "Funding Source",
      "Payment Method",
      "Category",
      "Amount",
      "Currency",
      `Amount (${baseCurr})`,
      "GST Rate %",
      `GST Credit (${baseCurr})`,
      "Status",
      "Receipt",
    ];
    const rows = filtered.map((e) => [
      new Date(e.expenseDate).toISOString().slice(0, 10),
      `"${e.vendor.replace(/"/g, '""')}"`,
      `"${e.description.replace(/"/g, '""')}"`,
      `"${e.spentBy.name}"`,
      e.spentBy.role,
      e.fundingSource,
      `"${e.paymentMethod}"`,
      `"${e.category}"`,
      e.amount,
      e.currency,
      e.amountInBase,
      e.gstRate,
      e.gstAmount,
      e.status,
      `"${e.receiptRef || "MISSING"}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.company.name.replace(/\s+/g, "_")}_Expenses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported accountant-ready CSV");
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative w-full sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
            <Input
              type="text"
              placeholder="Search vendor or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full py-1.5"
            />
          </div>

          <Select
            value={fundingFilter}
            onChange={(e) =>
              setFundingFilter(
                e.target.value as "ALL" | "COMPANY_MONEY" | "REIMBURSABLE"
              )
            }
            className="w-full sm:w-auto py-1.5"
          >
            <option value="ALL">All Funding Sources</option>
            <option value="COMPANY_MONEY">Company Money Only</option>
            <option value="REIMBURSABLE">Out-of-Pocket (Reimbursable)</option>
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto py-1.5"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REIMBURSED">Reimbursed / Settled</option>
            <option value="REJECTED">Rejected</option>
          </Select>

          <Select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="w-full sm:w-auto py-1.5"
          >
            <option value="ALL">All Directors &amp; Members</option>
            {data.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          <Button
            variant="outline"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="py-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Accountant CSV
          </Button>
          <Button onClick={onOpenNewExpense} className="py-1.5">
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </Button>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="w-5 h-5" />}
            title="No expenses found"
            description={
              data.expenses.length === 0
                ? "Start by logging a Company Money or Out-of-Pocket expense for your team."
                : "Try clearing your search or status filters to see more expenses."
            }
            action={
              <Button onClick={onOpenNewExpense}>
                <Plus className="w-3.5 h-3.5" />
                Log Expense
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/80">
                  <th className="py-3 px-4">Date &amp; Vendor</th>
                  <th className="py-3 px-4">Spent By</th>
                  <th className="py-3 px-4">Funding Source</th>
                  <th className="py-3 px-4">Category &amp; Dept</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {e.vendor}
                        </span>
                        {(e.isAnomalyFlag || e.isDuplicateFlag) && (
                          <span
                            title={e.anomalyReason || "Flagged"}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-medium"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {e.isDuplicateFlag ? "Duplicate?" : "Spike"}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {new Date(e.expenseDate).toLocaleDateString()} ·{" "}
                        {e.description}
                      </div>
                      <span
                        className={`text-[10px] ${
                          e.receiptRef ? "text-slate-400" : "text-amber-600"
                        }`}
                      >
                        {e.receiptRef
                          ? `Receipt: ${e.receiptRef}`
                          : "Missing receipt"}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {e.spentBy.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {e.spentBy.role}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <FundingSourceBadge fundingSource={e.fundingSource} />
                      <div className="text-[10px] text-slate-400 mt-1">
                        {e.paymentMethod}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-slate-700">{e.category}</div>
                      <div className="text-[10px] text-slate-400">
                        {e.department?.name || "General"}
                        {e.gstAmount > 0 && ` · GST ${e.gstRate}%`}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-semibold text-slate-900">
                        {formatMoney(e.amountInBase, baseCurr)}
                      </div>
                      {e.currency !== baseCurr && (
                        <div className="text-[10px] text-slate-400">
                          ({formatMoney(e.amount, e.currency)})
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={e.status} />
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {canApprove && e.status === "PENDING" && (
                          <>
                            <button
                              disabled={busyId === e.id}
                              onClick={() => handleAction(e.id, "APPROVE")}
                              title="Approve Expense"
                              className="p-1.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={busyId === e.id}
                              onClick={() => handleAction(e.id, "REJECT")}
                              title="Reject Expense"
                              className="p-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {canApprove &&
                          e.fundingSource === "REIMBURSABLE" &&
                          (e.status === "APPROVED" ||
                            e.status === "PENDING") && (
                            <button
                              disabled={busyId === e.id}
                              onClick={() => handleAction(e.id, "REIMBURSE")}
                              title="Settle Reimbursement (Pay Director from Company Cash)"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold cursor-pointer"
                            >
                              <Banknote className="w-3 h-3" />
                              Settle
                            </button>
                          )}

                        {(e.isAnomalyFlag || e.isDuplicateFlag) && (
                          <button
                            disabled={busyId === e.id}
                            onClick={() => handleAction(e.id, "DISMISS_FLAG")}
                            title="Dismiss Anomaly Flag"
                            className="px-1.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] cursor-pointer"
                          >
                            Clear Flag
                          </button>
                        )}

                        <button
                          disabled={busyId === e.id}
                          onClick={() => handleDelete(e.id)}
                          title="Delete Expense"
                          className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
