"use client";

import { ReactNode } from "react";

export type TrackerSummary = {
  completed: string;
  blockers: string;
  time: string;
  next: string;
};

export function TrackerSummaryTable({ summary }: { summary: TrackerSummary }) {
  const rows: Array<{ label: string; value: ReactNode; tone?: "danger" | "muted" }> = [
    { label: "Completed", value: summary.completed || "—" },
    {
      label: "Blockers",
      value: summary.blockers || "—",
      tone: summary.blockers ? "danger" : "muted",
    },
    { label: "Time Spent", value: summary.time || "—" },
    { label: "Next Plan", value: summary.next || "—" },
  ];

  return (
    <table className="w-full overflow-hidden rounded-lg border border-border text-sm">
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-border last:border-b-0">
            <td className="w-32 bg-background/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
              {row.label}
            </td>
            <td
              className={`px-3 py-2 text-sm ${
                row.tone === "danger"
                  ? "text-danger"
                  : row.tone === "muted"
                    ? "text-muted"
                    : "text-text"
              }`}
            >
              {row.value}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

