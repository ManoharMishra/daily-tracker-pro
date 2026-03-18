"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getMyAnalytics } from "@services/analyticsService";
import { ProductivityChart } from "@components/analytics/ProductivityChart";
import { TeamStats } from "@components/analytics/TeamStats";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function AnalyticsPage() {
  const { t } = useTranslation();
  const end = new Date();
  const start = startOfMonth(end);
  const from = toISODate(start);
  const to = toISODate(end);

  const { data: myAnalytics, isLoading, isError, error } = useQuery({
    queryKey: ["analytics", "me", from, to],
    queryFn: () => getMyAnalytics({ from, to }),
  });

  const chartData = [
    {
      name: t("employee.analytics.thisMonth"),
      submissions: myAnalytics?.submissionCount ?? 0,
      blockers: myAnalytics?.blockersCount ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">{t("employee.analytics.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("employee.analytics.subtitle")}</p>
      </div>

      {isError && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error?.message ?? t("employee.analytics.loadError")}
        </div>
      )}

      <TeamStats from={from} to={to} />

      <div>
        <h2 className="mb-3 text-lg font-medium text-text">
          {t("employee.analytics.overview")}
        </h2>
        <ProductivityChart data={chartData} isLoading={isLoading} />
      </div>
    </div>
  );
}
