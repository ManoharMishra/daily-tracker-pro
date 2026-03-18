"use client";

import { ReactNode } from "react";

type StatsCardProps = {
  title: string;
  value: string | number | null;
  subtitle?: string;
  icon?: ReactNode;
  variant?: "default" | "muted" | "success" | "warning";
};

const variantStyles = {
  default: "border-slate-700 bg-slate-800/50 text-slate-100",
  muted: "border-slate-700 bg-slate-800/30 text-slate-300",
  success: "border-emerald-800/50 bg-emerald-900/20 text-emerald-200",
  warning: "border-amber-800/50 bg-amber-900/20 text-amber-200",
};

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  variant = "default",
}: StatsCardProps) {
  return (
    <div
      className={`rounded-xl border px-4 py-4 shadow-sm transition hover:border-slate-600 ${variantStyles[variant]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-1 truncate text-2xl font-semibold tabular-nums">
            {value ?? "—"}
          </p>
          {subtitle != null && (
            <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>
        {icon != null && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700/50 text-slate-400">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
