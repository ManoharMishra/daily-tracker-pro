"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyAnalytics } from "@services/analyticsService";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function AnalyticsSummary() {
  const end = new Date();
  const start = startOfMonth(end);

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", "me", toISODate(start), toISODate(end)],
    queryFn: () => getMyAnalytics({ from: toISODate(start), to: toISODate(end) }),
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl bg-slate-700/50"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <p className="text-xs font-medium uppercase text-slate-500">Submissions</p>
        <p className="mt-1 text-2xl font-semibold text-slate-100">
          {data?.submissionCount ?? "—"}
        </p>
      </div>
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <p className="text-xs font-medium uppercase text-slate-500">Productivity</p>
        <p className="mt-1 text-2xl font-semibold text-slate-100">
          {data?.productivityScore != null ? data.productivityScore.toFixed(1) : "—"}
        </p>
      </div>
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <p className="text-xs font-medium uppercase text-slate-500">Blockers</p>
        <p className="mt-1 text-2xl font-semibold text-slate-100">
          {data?.blockersCount ?? "—"}
        </p>
      </div>
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <p className="text-xs font-medium uppercase text-slate-500">Period</p>
        <p className="mt-1 text-sm text-slate-300">
          {toISODate(start)} – {toISODate(end)}
        </p>
      </div>
    </div>
  );
}
