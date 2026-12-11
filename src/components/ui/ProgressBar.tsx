import React from "react";

interface ProgressBarProps {
  percent: number;
  tone?: "emerald" | "amber" | "rose";
  heightClass?: string;
}

const TONE_MAP = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
} as const;

export function ProgressBar({
  percent,
  tone = "emerald",
  heightClass = "h-2",
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={`w-full ${heightClass} bg-slate-100 rounded-full overflow-hidden`}
    >
      <div
        style={{ width: `${clamped}%` }}
        className={`h-full rounded-full transition-all ${TONE_MAP[tone]}`}
      />
    </div>
  );
}
