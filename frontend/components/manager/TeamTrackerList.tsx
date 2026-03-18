"use client";

import { useQuery } from "@tanstack/react-query";
import { listSubmissions } from "@services/managerService";
import type { Tracker } from "@services/trackerService";
import Link from "next/link";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { useTranslation } from "react-i18next";

function getCompletedPreview(
  content: string | undefined | null
): { label: string; text: string } {
  if (!content) return { label: "Completed", text: "—" };
  const lines = content.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { label: "Completed", text: "—" };

  const completedLine =
    lines.find((l) => l.toLowerCase().startsWith("completed")) ?? lines[0];
  const withoutLabel = completedLine.replace(/^completed\s*:\s*/i, "").trim();
  return {
    label: "Completed",
    text: withoutLabel || "—",
  };
}

export function TeamTrackerList() {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery({
    queryKey: ["manager", "submissions"],
    queryFn: () => listSubmissions({ page: 1, pageSize: 20 }),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const items = (data?.items ?? []) as Tracker[];

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-4 text-sm text-danger">
        {t("manager.teamTrackerList.error")}
      </div>
    );
  }

  if (isLoading) {
    return (
      <Card className="px-4 py-6">
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-card" />
          ))}
        </div>
      </Card>
    );
  }

  const content = (
    <div className="flex h-full flex-col overflow-hidden">
      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-4 py-8 text-sm text-muted">
          {t("manager.teamTrackerList.empty")}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <ul className="divide-y divide-border">
            {items.map((tracker) => (
              <li
                key={tracker.id}
                className="px-4 py-3 transition-colors hover:bg-background/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text">
                      {tracker.author?.name ?? tracker.author?.email ?? tracker.authorId}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">
                      <span className="font-medium text-text">
                        {t("manager.teamTrackerList.completedLabel")}:
                      </span>{" "}
                      <span>{getCompletedPreview(tracker.content).text}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(tracker.date).toLocaleDateString()} · {tracker.status}
                    </p>
                  </div>
                  <Link href={`/manager?tracker=${tracker.id}`} className="shrink-0">
                    <Button size="sm" variant="secondary">
                      {t("manager.teamTrackerList.reviewButton")}
                    </Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  return (
    <Card className="h-[70vh] overflow-hidden p-0">
      {content}
    </Card>
  );
}
