"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
}) {
  const base =
    "inline-flex items-center justify-center rounded-md border text-sm font-medium transition-colors disabled:opacity-60 disabled:pointer-events-none";
  const sizes = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm";
  const variants: Record<Variant, string> = {
    primary:
      "border-transparent bg-primary text-primary-foreground hover:opacity-95",
    secondary:
      "border-border bg-card text-text hover:bg-slate-100 dark:hover:bg-slate-800",
    ghost:
      "border-transparent bg-transparent text-text hover:bg-slate-100 dark:hover:bg-slate-800",
    danger:
      "border-transparent bg-danger text-primary-foreground hover:opacity-95",
  };

  return (
    <button
      {...props}
      className={`${base} ${sizes} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

