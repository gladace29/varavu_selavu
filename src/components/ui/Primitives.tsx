import React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-[#0f1623] border border-slate-800/90 rounded-xl p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2">
        {icon}
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 ${className}`}
    />
  );
}

export function Select({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500 ${className}`}
    >
      {children}
    </select>
  );
}

const BUTTON_VARIANTS = {
  primary: "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold",
  indigo: "bg-indigo-500 hover:bg-indigo-400 text-white font-semibold",
  outline:
    "border border-slate-700 hover:bg-slate-800 text-slate-200 font-medium",
  ghost: "hover:bg-slate-800 text-slate-400 hover:text-white",
} as const;

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_VARIANTS;
}) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function AlertBanner({
  message,
  tone = "error",
}: {
  message: string;
  tone?: "error" | "success";
}) {
  if (!message) return null;
  const styles =
    tone === "error"
      ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300";
  return (
    <div className={`px-3 py-2 rounded-lg border text-xs ${styles}`}>
      {message}
    </div>
  );
}
