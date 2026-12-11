import React from "react";
import { Building2, Wallet } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  APPROVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  REIMBURSED: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
  PENDING: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  REJECTED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${
        STATUS_STYLES[status] ?? "bg-slate-800 text-slate-300 border-slate-700"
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
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium text-xs">
        <Building2 className="w-3 h-3" />
        Company Money
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium text-xs">
      <Wallet className="w-3 h-3" />
      Out-of-Pocket
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
      {role}
    </span>
  );
}
