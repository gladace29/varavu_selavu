"use client";

import React, { useEffect, useState } from "react";
import { X, Building2, Wallet, Receipt } from "lucide-react";
import { CompanyUser, DepartmentBudget } from "@/types/spend";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/lib/finance";
import { apiRequest } from "@/lib/apiClient";
import { Input, Select, Button, AlertBanner } from "./ui/Primitives";

interface LogExpenseModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  currentUser: CompanyUser;
  users: CompanyUser[];
  budgets: DepartmentBudget[];
  defaultCurrency: "INR" | "USD";
}

export default function LogExpenseModal({
  open,
  onClose,
  onCreated,
  currentUser,
  users,
  budgets,
  defaultCurrency,
}: LogExpenseModalProps) {
  const [fundingSource, setFundingSource] = useState<
    "COMPANY_MONEY" | "REIMBURSABLE"
  >("COMPANY_MONEY");
  const [vendor, setVendor] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">(defaultCurrency);
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<string>(
    PAYMENT_METHODS[0]
  );
  const [departmentId, setDepartmentId] = useState<string>(budgets[0]?.id ?? "");
  const [spentByUserId, setSpentByUserId] = useState<string>(currentUser.id);
  const [gstRate, setGstRate] = useState("18");
  const [isTaxDeductible, setIsTaxDeductible] = useState(true);
  const [receiptRef, setReceiptRef] = useState("");
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await apiRequest("/api/expenses", {
        method: "POST",
        body: {
          vendor,
          description,
          amount: Number(amount),
          currency,
          fundingSource,
          paymentMethod:
            fundingSource === "REIMBURSABLE"
              ? "Personal Card / UPI"
              : paymentMethod,
          category,
          departmentId: departmentId || null,
          spentByUserId,
          gstRate: Number(gstRate),
          isTaxDeductible,
          receiptRef,
          expenseDate,
        },
      });
      setVendor("");
      setDescription("");
      setAmount("");
      setReceiptRef("");
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50/95 backdrop-blur-xs">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Log Business Expense
            </h2>
            <p className="text-xs text-slate-500">
              Mark whether this spend came from Company Money or Out-of-Pocket
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[82vh] overflow-y-auto"
        >
          <AlertBanner message={error} tone="error" />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Funding Source (Who paid?)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setFundingSource("COMPANY_MONEY");
                  setPaymentMethod(PAYMENT_METHODS[0]);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  fundingSource === "COMPANY_MONEY"
                    ? "bg-emerald-50 border-emerald-500 text-slate-900 ring-2 ring-emerald-500/15"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  Company Money
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Paid via Company Card, Bank, or Petty Cash. Deducts from cash
                  balance.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFundingSource("REIMBURSABLE");
                  setPaymentMethod("Personal Card / UPI");
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  fundingSource === "REIMBURSABLE"
                    ? "bg-amber-50 border-amber-500 text-slate-900 ring-2 ring-amber-500/15"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <Wallet className="w-4 h-4 text-amber-600" />
                  Out-of-Pocket
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Paid personally by Director/Member. Tracked as owed
                  reimbursement.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vendor / Merchant
              </label>
              <Input
                type="text"
                required
                placeholder="e.g. AWS, IndiGo, WeWork"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Spent By (Director / Member)
              </label>
              <Select
                value={spentByUserId}
                onChange={(e) => setSpentByUserId(e.target.value)}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Currency
              </label>
              <Select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "INR" | "USD")}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Amount
              </label>
              <Input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Date
              </label>
              <Input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Department / Cost Center
              </label>
              <Select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {budgets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {fundingSource === "COMPANY_MONEY" && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Company Payment Method
                </label>
                <Select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {PAYMENT_METHODS.slice(0, 3).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                GST / Tax Input Credit (%)
              </label>
              <Select
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
              >
                <option value="0">0% (Exempt / Intl)</option>
                <option value="5">5% GST</option>
                <option value="12">12% GST</option>
                <option value="18">18% GST</option>
                <option value="28">28% GST</option>
              </Select>
            </div>
            {fundingSource === "REIMBURSABLE" && (
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTaxDeductible}
                    onChange={(e) => setIsTaxDeductible(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Tax-Deductible Business Expense
                </label>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Description / Business Purpose
            </label>
            <Input
              type="text"
              placeholder="Why was this expense incurred?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Receipt / Invoice Reference (Audit Trail)
            </label>
            <div className="relative">
              <Receipt className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
              <Input
                type="text"
                placeholder="e.g. INV-2026-042.pdf or Drive link"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Expense"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
