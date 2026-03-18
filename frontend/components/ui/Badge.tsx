"use client";

import { ReactNode } from "react";

type Tone = "success" | "pending" | "info" | "danger" | "neutral";

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const tones: Record<Tone, string> = {
    success: "bg-success/15 text-success border-success/30",
    pending: "bg-warning/15 text-warning border-warning/30",
    info: "bg-primary/15 text-primary border-primary/30",
    danger: "bg-danger/15 text-danger border-danger/30",
    neutral: "bg-slate-500/10 text-muted border-border",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

