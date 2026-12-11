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
  valueClassName = "text-white",
  rightBadge,
}: KpiCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
        <span>{label}</span>
        {icon}
      </div>
      <div className={`text-2xl font-bold mt-2 tabular-nums ${valueClassName}`}>
        {value}
      </div>
      {(subtext || rightBadge) && (
        <div className="text-xs text-slate-400 mt-1.5 flex items-center justify-between">
          <span>{subtext}</span>
          {rightBadge}
        </div>
      )}
    </Card>
  );
}
