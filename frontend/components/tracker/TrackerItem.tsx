"use client";

import { ReactNode, useMemo, useState } from "react";
import type { Tracker, TrackerAnswerRow } from "@services/trackerService";

const statusLabels: Record<string, string> = {
  PENDING_AI: "Processing",
  PROCESSED: "Processed",
  FAILED: "Failed",
};

const statusStyles: Record<string, string> = {
  PENDING_AI: "bg-warning/15 text-warning",
  PROCESSED: "bg-success/15 text-success",
  FAILED: "bg-danger/15 text-danger",
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

function truncate(text: string, maxLen: number) {
  if (!text) return "—";
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim() + "…";
}

type TrackerItemProps = {
  tracker: Tracker;
  maxContentLength?: number;
  showTime?: boolean;
  answers?: TrackerAnswerRow[];
  statusOverride?: ReactNode;
};

export function TrackerItem({
  tracker,
  maxContentLength = 200,
  showTime = false,
  answers,
  statusOverride,
}: TrackerItemProps) {
  const hasAnswers = (answers?.length ?? 0) > 0;
  const [mode, setMode] = useState<"table" | "text">(hasAnswers ? "table" : "text");
  const rows = useMemo(() => (answers ?? []).slice().sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999)), [answers]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted">
          {formatDate(tracker.date)}
          {showTime && ` at ${new Date(tracker.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`}
        </span>
        {hasAnswers && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className={`rounded border border-border px-2 py-0.5 text-xs transition-colors ${
                mode === "table" ? "bg-card text-text" : "text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              onClick={() => setMode("table")}
            >
              Table
            </button>
            <button
              type="button"
              className={`rounded border border-border px-2 py-0.5 text-xs transition-colors ${
                mode === "text" ? "bg-card text-text" : "text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              onClick={() => setMode("text")}
            >
              Text
            </button>
          </div>
        )}
        {statusOverride ? (
          <div className="shrink-0">{statusOverride}</div>
        ) : (
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium ${
              statusStyles[tracker.status] ?? "bg-slate-500/10 text-muted border border-border"
            }`}
          >
            {statusLabels[tracker.status] ?? tracker.status}
          </span>
        )}
      </div>
      {hasAnswers && mode === "table" ? (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="py-1 pr-3">Question</th>
                <th className="py-1">Answer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.questionId} className="text-text">
                  <td className="py-2 pr-3 align-top text-muted">{r.question ?? "—"}</td>
                  <td className="py-2">{r.answer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-1 line-clamp-3 text-sm text-text">
          {truncate(tracker.content ?? "", maxContentLength)}
        </p>
      )}
    </>
  );
}
