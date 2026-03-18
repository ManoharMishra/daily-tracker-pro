"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { getTeamTasks, type Task } from "@services/taskService";
import { updateTaskStatus } from "@services/taskStatusService";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";

function norm(s: string) {
  return String(s ?? "").toUpperCase();
}

function toneFor(status: string): "success" | "neutral" | "info" | "pending" | "danger" {
  const st = norm(status);
  if (st === "DONE") return "success";
  if (st === "CLOSED") return "neutral";
  if (st === "IN_PROGRESS") return "info";
  if (st === "OPEN") return "pending";
  return "neutral";
}

export function TeamTaskList() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["manager", "tasks", "team"],
    queryFn: getTeamTasks,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const closeMut = useMutation({
    mutationFn: ({ id }: { id: string }) => updateTaskStatus(id, "CLOSED"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["manager", "tasks", "team"] });
    },
  });

  const items = useMemo(() => (data ?? []) as Task[], [data]);

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-4 text-sm text-danger">
        Failed to load tasks. Try again.
      </div>
    );
  }

  if (isLoading) {
    return (
      <Card className="px-4 py-6">
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-card" />
          ))}
        </div>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="px-4 py-6">
        <p className="text-sm text-muted">No team tasks yet.</p>
      </Card>
    );
  }

  return (
    <Card className="h-[60vh] overflow-hidden p-0">
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <ul className="divide-y divide-border">
            {items.map((t) => {
              const st = norm(t.status);
              return (
                <li
                  key={t.id}
                  className="px-4 py-3 transition-colors hover:bg-background/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-text">{t.title}</p>
                        <Badge tone={toneFor(st)}>{st}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        To{" "}
                        <span className="text-text">
                          {t.assignedToUser?.name ?? t.assignedToUser?.email ?? t.assignedToUserId}
                        </span>{" "}
                        · by{" "}
                        <span className="text-text">
                          {t.createdByUser?.name ?? t.createdByUser?.email ?? t.createdByUserId}
                        </span>
                        {t.dueDate ? ` · Due ${new Date(t.dueDate).toLocaleDateString()}` : ""}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <Link href={`/task/${t.id}`}>
                        <Button size="sm" variant="secondary">
                          Open
                        </Button>
                      </Link>
                      {st !== "CLOSED" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={closeMut.isPending}
                          onClick={() => closeMut.mutate({ id: t.id })}
                        >
                          Mark closed
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}

