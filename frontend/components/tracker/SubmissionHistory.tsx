"use client";

import type { Tracker } from "@services/trackerService";

type SubmissionHistoryProps = {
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
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year:
      new Date(dateStr).getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncate(text: string, maxLen: number) {
  if (!text) return "—";
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim() + "…";
}

export function SubmissionHistory({
  submissions,
  isLoading,
  maxItems = 20,
}: SubmissionHistoryProps) {
  const list = submissions.slice(0, maxItems);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
        <h2 className="mb-3 text-lg font-semibold text-slate-100">
          Submission history
        </h2>
        <ul className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <li
              key={i}
              className="h-20 animate-pulse rounded-lg bg-slate-700/50"
            />
          ))}
        </ul>
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-6">
        <h2 className="mb-3 text-lg font-semibold text-slate-100">
          Submission history
        </h2>
        <p className="text-slate-500">No submissions yet. Submit your first update above.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
      <h2 className="mb-3 text-lg font-semibold text-slate-100">
        Submission history
      </h2>
      <ul className="space-y-2">
        {list.map((s) => (
          <li
            key={s.id}
            className="rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-slate-500">
                {formatDate(s.date)} at {formatTime(s.createdAt)}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                  statusStyles[s.status] ?? "bg-slate-600 text-slate-300"
                }`}
              >
                {statusLabels[s.status] ?? s.status}
              </span>
            </div>
            <p className="mt-2 line-clamp-3 text-sm text-slate-200">
              {truncate(s.content ?? "", 200)}
            </p>
          </li>
        ))}
      </ul>
      {submissions.length > maxItems && (
        <p className="mt-3 text-center text-sm text-slate-500">
          Showing latest {maxItems} of {submissions.length}
        </p>
      )}
    </div>
  );
}
