"use client";

import type { Tracker } from "@services/trackerService";
import Link from "next/link";

type RecentSubmissionsProps = {
  submissions: Tracker[];
  isLoading?: boolean;
  maxItems?: number;
};

const statusLabels: Record<string, string> = {
  PENDING_AI: "Processing",
  PROCESSED: "Processed",
  FAILED: "Failed",
};

const statusStyles: Record<string, string> = {
  PENDING_AI: "bg-amber-500/20 text-amber-300",
  PROCESSED: "bg-emerald-500/20 text-emerald-300",
  FAILED: "bg-red-500/20 text-red-300",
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
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim() + "…";
}

export function RecentSubmissions({
  submissions,
  isLoading,
  maxItems = 5,
}: RecentSubmissionsProps) {
  const list = submissions.slice(0, maxItems);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Recent submissions
        </h2>
        <ul className="space-y-2">
          {[1, 2, 3].map((i) => (
            <li
              key={i}
              className="h-14 animate-pulse rounded-lg bg-slate-700/50"
            />
          ))}
        </ul>
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Recent submissions
        </h2>
        <p className="text-sm text-slate-500">No submissions yet.</p>
        <Link
          href="/tracker"
          className="mt-3 inline-block text-sm font-medium text-sky-400 hover:text-sky-300"
        >
          Submit your first update →
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
        Recent submissions
      </h2>
      <ul className="space-y-2">
        {list.map((s) => (
          <li key={s.id}>
            <Link
              href="/tracker"
              className="block rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-2 transition hover:border-slate-600 hover:bg-slate-700/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">{formatDate(s.date)}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-xs font-medium ${statusStyles[s.status] ?? "bg-slate-600 text-slate-300"}`}
                >
                  {statusLabels[s.status] ?? s.status}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-slate-200">
                {truncate(s.content ?? "No content", 80)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {submissions.length > maxItems && (
        <Link
          href="/tracker"
          className="mt-3 block text-center text-sm font-medium text-sky-400 hover:text-sky-300"
        >
          View all →
        </Link>
      )}
    </div>
  );
}
