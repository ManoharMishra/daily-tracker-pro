"use client";

import { useMemo, useState } from "react";

export type HierarchyTreeNode = {
  id: string;
  email: string;
  name: string | null;
  role: "EMPLOYEE" | "MANAGER" | "ADMIN" | string;
  managerId: string | null;
  department?: { id: string; name: string } | null;
  latestTracker?: { id: string; date: string; status: string } | null;
  productivityScore?: number | null;
  pendingTasksCount?: number | null;
  children: HierarchyTreeNode[];
};

function fmtProd(score: number | null | undefined) {
  if (score == null || Number.isNaN(score)) return "—";
  return score.toFixed(1);
}

function fmtDate(isoOrDate: string | undefined | null) {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
}

export function HierarchyNode({
  node,
  departmentFilter,
  onViewTracker,
  onAssignTask,
}: {
  node: HierarchyTreeNode;
  departmentFilter?: string;
  onViewTracker: (trackerId: string) => void;
  onAssignTask: (userId: string) => void;
}) {
  const [open, setOpen] = useState(true);

  const visibleChildren = useMemo(() => {
    const kids = node.children ?? [];
    if (!departmentFilter) return kids;
    const filter = departmentFilter.trim();
    if (!filter) return kids;
    return kids.filter((c) => {
      const dept = c.department?.name ?? "";
      if (dept === filter) return true;
      // keep parent nodes that contain matches deeper down
      const stack = [...(c.children ?? [])];
      while (stack.length) {
        const cur = stack.pop()!;
        if ((cur.department?.name ?? "") === filter) return true;
        stack.push(...(cur.children ?? []));
      }
      return false;
    });
  }, [departmentFilter, node.children]);

  const displayName = node.name ?? node.email;
  const roleIcon = node.role === "MANAGER" ? "👨‍💼" : "👤";
  const latest = node.latestTracker ?? null;
  const pendingBadge =
    latest && String(latest.status).toUpperCase() === "PENDING" ? "Pending" : null;
  const tasksBadge =
    node.pendingTasksCount != null ? String(node.pendingTasksCount) : "—";

  return (
    <div className="pl-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background/40 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm text-text"
          title="Expand/collapse"
        >
          <span className="text-base">{roleIcon}</span>
          <span className="truncate font-medium">{displayName}</span>
          <span className="text-xs text-muted">
            {node.department?.name ? `• ${node.department.name}` : ""}
          </span>
          <span className="ml-2 text-xs text-muted">
            Prod: {fmtProd(node.productivityScore)}
          </span>
          <span className="ml-2 text-xs text-muted">
            Last: {fmtDate(latest?.date)}
          </span>
          {pendingBadge ? (
            <span className="ml-2 rounded-full bg-warning/15 px-2 py-0.5 text-xs text-warning">
              {pendingBadge}
            </span>
          ) : null}
          <span className="ml-2 rounded-full bg-slate-500/10 px-2 py-0.5 text-xs text-muted border border-border">
            Tasks: {tasksBadge}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-text transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
            onClick={() => latest?.id && onViewTracker(latest.id)}
            disabled={!latest?.id}
            title={latest?.id ? "Open latest tracker" : "No tracker yet"}
          >
            View Tracker
          </button>
          <button
            type="button"
            className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:opacity-95"
            onClick={() => onAssignTask(node.id)}
          >
            Assign Task
          </button>
        </div>
      </div>

      {open && visibleChildren.length > 0 ? (
        <div className="mt-2 space-y-2 border-l border-border">
          {visibleChildren.map((child) => (
            <HierarchyNode
              key={child.id}
              node={child}
              departmentFilter={departmentFilter}
              onViewTracker={onViewTracker}
              onAssignTask={onAssignTask}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

