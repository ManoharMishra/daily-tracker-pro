"use client";

import type { Tracker } from "@services/trackerService";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { TrackerItem } from "@components/tracker/TrackerItem";
import { Card } from "@components/ui/Card";

type RecentTrackersProps = {
  trackers: Tracker[];
  isLoading?: boolean;
  maxItems?: number;
};

export function RecentTrackers({
  trackers,
  isLoading,
  maxItems = 5,
}: RecentTrackersProps) {
  const { t } = useTranslation();
  const list = trackers.slice(0, maxItems);

  if (isLoading) {
    return (
      <Card className="px-4 py-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
          {t("employee.recentTrackers.title")}
        </h2>
        <ul className="space-y-2">
          {[1, 2, 3].map((i) => (
            <li key={i} className="h-14 animate-pulse rounded-lg bg-background/60" />
          ))}
        </ul>
      </Card>
    );
  }

  if (list.length === 0) {
    return (
      <Card className="px-4 py-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
          {t("employee.recentTrackers.title")}
        </h2>
        <p className="text-sm text-muted">{t("employee.recentTrackers.empty")}</p>
        <Link
          href="/tracker"
          className="mt-3 inline-block text-sm font-medium text-primary hover:opacity-90"
        >
          {t("employee.recentTrackers.submitFirst")}
        </Link>
      </Card>
    );
  }

  return (
    <Card className="px-4 py-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
        {t("employee.recentTrackers.title")}
      </h2>
      <div className="max-h-[520px] overflow-y-auto pr-1">
        <ul className="space-y-2">
          {list.map((tracker) => (
            <li key={tracker.id}>
              <Link
                href={`/tracker/${tracker.id}`}
                className="block rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:bg-background/60"
              >
                <TrackerItem
                  tracker={tracker}
                  maxContentLength={80}
                  statusOverride={
                    <span className="text-xs font-medium text-success">
                      {t("employee.recentTrackers.openThread")}
                    </span>
                  }
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {trackers.length > maxItems && (
        <Link
          href="/tracker"
          className="mt-3 block text-center text-sm font-medium text-primary hover:opacity-90"
        >
          {t("employee.recentTrackers.viewAll")}
        </Link>
      )}
    </Card>
  );
}
