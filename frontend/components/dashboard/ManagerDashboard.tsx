"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  getHierarchy,
  type HierarchyTreeNode,
} from "@services/managerService";
import { getTeamMembers } from "@services/userService";
import { getTeamAnalytics } from "@services/analyticsService";
import { createTask } from "@services/taskService";
import { getTeamAlerts } from "@services/alertService";
import { useAuthStore } from "@store/useAuthStore";
import { useUIStore } from "@store/uiStore";
import HierarchyNode from "@components/HierarchyNode";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";
import { useTranslation } from "react-i18next";
import { TeamTaskList } from "@components/manager/TeamTaskList";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function ManagerDashboard() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [viewByDepartment, setViewByDepartment] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const assignSectionRef = useRef<HTMLDivElement | null>(null);
  const addToast = useUIStore((s) => s.addToast);
  const { t } = useTranslation();

  // Protect access (MANAGER/ADMIN only)
  if (!user || (user.role !== "MANAGER" && user.role !== "ADMIN")) {
    router.push("/dashboard");
    return null;
  }

  const today = toISODate(new Date());

  const { data, isLoading } = useQuery({
    queryKey: ["managerHierarchy"],
    queryFn: getHierarchy,
  });

  const { data: directTeam } = useQuery({
    queryKey: ["manager", "team"],
    queryFn: getTeamMembers,
  });

  const { data: teamAlerts } = useQuery({
    queryKey: ["manager", "alerts", "team"],
    queryFn: getTeamAlerts,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const { data: teamAnalytics } = useQuery({
    queryKey: ["manager", "analytics", "team"],
    queryFn: () => getTeamAnalytics({}),
  });

  const tree = data?.tree ?? [];
  const fallbackTree = useMemo(() => {
    if (!user || !directTeam || directTeam.length === 0) return null;
    return [
      {
        id: user.id,
        email: user.email,
        name: user.name ?? null,
        role: user.role,
        managerId: null,
        department: null,
        latestTracker: null,
        productivityScore: null,
        pendingTasksCount: null,
        children: directTeam.map((m) => ({
          id: m.id,
          email: m.email,
          name: m.name ?? null,
          role: String(m.role ?? ""),
          managerId: m.managerId ?? null,
          department: (m as any).department ?? null,
          latestTracker: null,
          productivityScore: null,
          pendingTasksCount: null,
          children: [],
        })),
      },
    ] as any[];
  }, [user, directTeam]);

  const treeToUse: any[] = tree && tree.length > 0 ? (tree as any[]) : fallbackTree ?? [];
  const treeRoot = treeToUse[0] ?? null;
  const avgProductivity =
    teamAnalytics?.productivityScore != null
      ? String(
          teamAnalytics.productivityScore.toFixed?.(1) ?? teamAnalytics.productivityScore,
        )
      : "—";

  // Assign task
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [taskTitle, setTaskTitle] = useState<string>("");
  const [taskDescription, setTaskDescription] = useState<string>("");

  const assignTask = useMutation({
    mutationFn: async () =>
      createTask({
        title: taskTitle,
        description: taskDescription || undefined,
        assignedToUserId: assigneeId,
      }),
    onSuccess: () => {
      setTaskTitle("");
      setTaskDescription("");
      addToast("Task assigned successfully", "success");
    },
    onError: (e: any) => {
      addToast(e?.message ?? "Failed to assign task", "error");
    },
  });

  const flatMembersFromTree = useMemo(() => {
    const out: Array<{
      id: string;
      email: string;
      name: string | null;
      department?: { id: string; name: string } | null;
      role: string;
    }> = [];
    const stack: HierarchyTreeNode[] = [...(treeToUse as any[])];
    const seen = new Set<string>();
    while (stack.length) {
      const n = stack.shift()!;
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      if (n.id !== user.id) {
        out.push({
          id: n.id,
          email: n.email,
          name: n.name ?? null,
          department: (n as any).department ?? null,
          role: n.role,
        });
      }
      stack.unshift(...(n.children ?? []));
    }
    return out;
  }, [treeToUse, user.id]);

  const flatMembers = useMemo(() => {
    if (directTeam && directTeam.length > 0) {
      return directTeam.map((m) => ({
        id: m.id,
        email: m.email,
        name: m.name ?? null,
        department: (m as any).department ?? null,
        role: String(m.role ?? ""),
      }));
    }
    return flatMembersFromTree;
  }, [directTeam, flatMembersFromTree]);

  const departments = useMemo(() => {
    const names = new Set<string>();
    for (const m of flatMembers as any[]) {
      const n = m?.department?.name as string | undefined;
      if (n) names.add(n);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [flatMembers]);

  const filteredMembersCount = useMemo(() => {
    if (!departmentFilter) return flatMembers.length;
    return flatMembers.filter((m: any) => m.department?.name === departmentFilter).length;
  }, [departmentFilter, flatMembers]);

  const trackersToday = "—";

  if (isLoading) {
    return <div className="p-4 text-text">{t("manager.dashboard.loading")}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">
          {t("manager.dashboard.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {t("manager.dashboard.subtitle")}
        </p>
      </div>

      {/* SECTION 1: SUMMARY CARDS */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.dashboard.cards.teamMembers")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">{filteredMembersCount}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.dashboard.cards.trackersToday")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">{trackersToday}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.dashboard.cards.hierarchyDepth")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">{flatMembers.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.dashboard.cards.avgProductivity")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">{avgProductivity}</p>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <CardHeader
            title={t("manager.dashboard.hierarchy.title")}
            subtitle={t("manager.dashboard.hierarchy.subtitle")}
            right={
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => setViewByDepartment((v) => !v)}>
                  {viewByDepartment
                    ? t("manager.dashboard.hierarchy.buttonWithDept")
                    : t("manager.dashboard.hierarchy.buttonNoDept")}
                </Button>
                <select
                  className="rounded-md border border-border bg-card px-3 py-1.5 text-xs text-text disabled:opacity-60"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  disabled={!viewByDepartment || departments.length === 0}
                >
                  <option value="">{t("manager.dashboard.hierarchy.allDepartments")}</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            }
          />

          {!treeRoot ? (
            <p className="text-sm text-muted">
              {t("manager.dashboard.hierarchy.noHierarchy")}
            </p>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {treeToUse.map((node: any) => (
                <HierarchyNode
                  key={node.id}
                  node={node}
                  departmentFilter={viewByDepartment ? departmentFilter : ""}
                  onViewTracker={(trackerId: string) => {
                    if (!trackerId) return;
                    router.push(`/manager?tracker=${trackerId}`);
                  }}
                  onAssignTask={(userId: string) => {
                    setAssigneeId(userId);
                    assignSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                />
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div ref={assignSectionRef} />
          <CardHeader
            title={t("manager.dashboard.assign.title")}
            subtitle={t("manager.dashboard.assign.subtitle")}
          />
          <div className="grid gap-3">
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
            >
              <option value="">{t("manager.dashboard.assign.selectPlaceholder")}</option>
              {flatMembers.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.name ?? m.email}
                </option>
              ))}
            </select>
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={t("manager.dashboard.assign.taskTitle")}
              className="rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
            />
            <textarea
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder={t("manager.dashboard.assign.taskDescription")}
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
              rows={3}
            />
            <div className="flex justify-end">
              <Button
                variant="primary"
                disabled={!assigneeId || !taskTitle || assignTask.isPending}
                onClick={() => assignTask.mutate()}
              >
                {t("manager.dashboard.assign.assignButton")}
              </Button>
            </div>
          </div>
        </Card>
      </section>

      <section>
        <Card className="p-6">
          <CardHeader
            title={t("manager.dashboard.alerts.title")}
            subtitle={t("manager.dashboard.alerts.subtitle")}
          />
          {(!teamAlerts || Object.keys(teamAlerts.byUser ?? {}).length === 0) ? (
            <p className="text-sm text-muted">
              {t("manager.dashboard.alerts.none")}
            </p>
          ) : (
            <div className="space-y-3">
              {flatMembers.map((m: any) => {
                const list = (teamAlerts.byUser?.[m.id] ?? []).slice(0, 5);
                if (list.length === 0) return null;
                return (
                  <div key={m.id} className="rounded-lg border border-border bg-background/40 p-3">
                    <p className="text-sm font-medium text-text">{m.name ?? m.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {list.map((a) => {
                        const tone =
                          a.type === "REPEATED_BLOCKERS"
                            ? "danger"
                            : a.type === "LOW_PRODUCTIVITY"
                              ? "pending"
                              : "neutral";
                        const icon =
                          a.type === "REPEATED_BLOCKERS"
                            ? "🔴"
                            : a.type === "LOW_PRODUCTIVITY"
                              ? "🟡"
                              : "⚪";
                        return (
                          <Badge key={a.id} tone={tone}>
                            {icon} {a.message}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </section>

      <section>
        <Card className="p-6">
          <CardHeader title="Team tasks" subtitle="Tasks across your team" />
          <div className="mt-3">
            <TeamTaskList />
          </div>
        </Card>
      </section>

      {/* (Removed) Old submissions-based insights */}

    </div>
  );
}

