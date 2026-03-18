"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getMyAnalytics, getTeamAnalytics } from "@services/analyticsService";
import { Card } from "@components/ui/Card";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

type TeamStatsProps = {
  from: string;
  to: string;
};

export function TeamStats({ from, to }: TeamStatsProps) {
  const { t } = useTranslation();
  const { data: myData, isLoading: myLoading } = useQuery({
    queryKey: ["analytics", "me", from, to],
    queryFn: () => getMyAnalytics({ from, to }),
  });

  const { data: teamData, isLoading: teamLoading } = useQuery({
    queryKey: ["analytics", "team", from, to],
    queryFn: () => getTeamAnalytics({ from, to }),
  });

  const isLoading = myLoading || teamLoading;

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-background/60" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="p-4">
        <p className="text-xs font-medium uppercase text-muted">
          {t("employee.analytics.mySubmissions")}
        </p>
        <p className="mt-1 text-2xl font-semibold text-text">
          {myData?.submissionCount ?? "—"}
        </p>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium uppercase text-muted">
          {t("employee.analytics.myProductivity")}
        </p>
        <p className="mt-1 text-2xl font-semibold text-text">
          {myData?.productivityScore != null ? myData.productivityScore.toFixed(1) : "—"}
        </p>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium uppercase text-muted">
          {t("employee.analytics.teamSubmissions")}
        </p>
        <p className="mt-1 text-2xl font-semibold text-text">
          {teamData?.submissionCount ?? "—"}
        </p>
      </Card>
      <Card className="p-4">
        <p className="text-xs font-medium uppercase text-muted">
          {t("employee.analytics.blockers")}
        </p>
        <p className="mt-1 text-2xl font-semibold text-text">
          {myData?.blockersCount ?? teamData?.blockersCount ?? "—"}
        </p>
      </Card>
    </div>
  );
}
