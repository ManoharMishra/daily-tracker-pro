"use client";

import type { Tracker } from "@services/trackerService";
import { useTranslation } from "react-i18next";
import { TrackerItem } from "./TrackerItem";
import { Card } from "@components/ui/Card";
import Link from "next/link";

type TrackerHistoryProps = {
  trackers: Tracker[];
  isLoading?: boolean;
  maxItems?: number;
};

export function TrackerHistory({
  trackers,
  isLoading,
  maxItems = 20,
}: TrackerHistoryProps) {
  const { t } = useTranslation();
  const list = trackers.slice(0, maxItems);

  if (isLoading) {
    return (
      <Card className="px-4 py-4">
        <h2 className="mb-3 text-lg font-semibold text-text">
          {t("employee.trackerHistory.title")}
        </h2>
        <ul className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <li key={i} className="h-20 animate-pulse rounded-lg bg-background/60" />
          ))}
        </ul>
      </Card>
    );
  }

  if (list.length === 0) {
    return (
      <Card className="px-4 py-6">
        <h2 className="mb-3 text-lg font-semibold text-text">
          {t("employee.trackerHistory.title")}
        </h2>
        <p className="text-muted">{t("employee.trackerHistory.empty")}</p>
      </Card>
    );
  }

  return (
    <Card className="px-4 py-4">
      <h2 className="mb-3 text-lg font-semibold text-text">
        {t("employee.trackerHistory.title")}
      </h2>
      <div className="max-h-[520px] overflow-y-auto pr-1">
        <ul className="space-y-2">
          {list.map((tracker) => (
            <li key={tracker.id}>
              <Link
                href={`/tracker/${tracker.id}`}
                className="block rounded-lg border border-border bg-card px-3 py-3 transition-colors hover:bg-background/60"
              >
                <TrackerItem
                  tracker={tracker}
                  maxContentLength={200}
                  showTime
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
        <p className="mt-3 text-center text-sm text-muted">
          {t("employee.trackerHistory.showing", { max: maxItems, total: trackers.length })}
        </p>
      )}
    </Card>
  );
}
