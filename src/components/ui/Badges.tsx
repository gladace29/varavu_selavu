import React from "react";
import { Building2, Wallet } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REIMBURSED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
        STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

export function FundingSourceBadge({
  fundingSource,
}: {
  fundingSource: "COMPANY_MONEY" | "REIMBURSABLE";
}) {
  if (fundingSource === "COMPANY_MONEY") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-xs">
        <Building2 className="w-3 h-3" />
        Company Money
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-medium text-xs">
      <Wallet className="w-3 h-3" />
      Out-of-Pocket
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  return (
    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
      {role}
    </span>
  );
}
