"use client";

import { useQuery } from "@tanstack/react-query";
import { listSubmissions } from "@services/managerService";
import type { Tracker } from "@services/trackerService";
import Link from "next/link";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";

export function TeamTrackersList() {
  const { data, isLoading } = useQuery({
    queryKey: ["manager", "submissions"],
    queryFn: () => listSubmissions({ page: 1, pageSize: 20 }),
  });

  const items = (data?.items ?? []) as Tracker[];

  if (isLoading) {
    return (
      <Card className="px-4 py-6">
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-lg bg-card"
            />
          ))}
        </div>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="px-4 py-8 text-center text-muted">
        No team trackers to review yet.
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <ul className="divide-y divide-border">
        {items.map((t) => (
          <li key={t.id} className="px-4 py-3 transition-colors hover:bg-background/60">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text">
                  {t.author?.name ?? t.author?.email ?? t.authorId}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">
                  {t.content}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {new Date(t.date).toLocaleDateString()} · {t.status}
                </p>
              </div>
              <Link href={`/manager?tracker=${t.id}`} className="shrink-0">
                <Button size="sm" variant="secondary">Review</Button>
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
