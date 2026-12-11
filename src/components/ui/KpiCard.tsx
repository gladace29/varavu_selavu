import React from "react";
import { Card } from "./Primitives";

interface KpiCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: React.ReactNode;
  valueClassName?: string;
  rightBadge?: React.ReactNode;
}

export function KpiCard({
  label,
  value,
  subtext,
  icon,
  valueClassName = "text-slate-900",
  rightBadge,
}: KpiCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>{label}</span>
        <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
          {icon}
        </div>
      </div>
      <div className={`text-2xl font-bold mt-2 tabular-nums ${valueClassName}`}>
        {value}
      </div>
      {(subtext || rightBadge) && (
        <div className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
          <span>{subtext}</span>
          {rightBadge}
        </div>
      )}
    </Card>
  );
}
