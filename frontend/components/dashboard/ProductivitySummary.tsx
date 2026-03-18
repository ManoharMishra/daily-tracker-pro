"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyAnalytics } from "@services/analyticsService";
import { getAiReport } from "@services/trackerService";

type ProductivitySummaryProps = {
  weekStart: string;
  weekEnd: string;
  latestProcessedTrackerId: string | null;
};

function formatProductivity(score: number | null | undefined): string {
  if (score == null) return "—";
  if (score < 1.5) return "Low";
  if (score < 2.5) return "Medium";
  return "High";
}

export function ProductivitySummary({
  weekStart,
  weekEnd,
  latestProcessedTrackerId,
}: ProductivitySummaryProps) {
  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ["dashboard", "analytics", "me", weekStart, weekEnd],
    queryFn: () => getMyAnalytics({ from: weekStart, to: weekEnd }),
  });

  const { data: aiReport } = useQuery({
    queryKey: ["dashboard", "ai-report", latestProcessedTrackerId],
    queryFn: () => getAiReport(latestProcessedTrackerId!),
    enabled: !!latestProcessedTrackerId,
  });

  if (loadingAnalytics) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Productivity summary
        </h2>
        <div className="h-24 animate-pulse rounded-lg bg-slate-700/50" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
        Productivity summary
      </h2>
      <div className="space-y-2 text-sm">
        <p className="text-slate-300">
          <span className="text-slate-500">Weekly score:</span>{" "}
          {formatProductivity(analytics?.productivityScore)}
        </p>
        <p className="text-slate-300">
          <span className="text-slate-500">Submissions:</span>{" "}
          {analytics?.submissionCount ?? 0}
        </p>
        <p className="text-slate-300">
          <span className="text-slate-500">Blockers:</span>{" "}
          {analytics?.blockersCount ?? 0}
        </p>
        {aiReport?.productivity && (
          <p className="mt-2 text-slate-400">
            <span className="font-medium text-slate-300">Latest AI:</span>{" "}
            {aiReport.productivity}
          </p>
        )}
      </div>
    </div>
  );
}
