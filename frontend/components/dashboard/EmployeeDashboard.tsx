"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getMySubmissions, getAiReport, getTrackerById, type Tracker } from "@services/trackerService";
import { getMyAnalytics } from "@services/analyticsService";
import { getMyTasks, type Task } from "@services/taskService";
import { uploadVoice } from "@services/voiceService";
import { getMyAlerts } from "@services/alertService";
import { RecentTrackers } from "./RecentTrackers";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

function formatProductivity(
  score: number | null | undefined,
  t: TFunction
): string {
  if (score == null) return "—";
  if (score < 1.5) return t("employee.dashboard.prodLow");
  if (score < 2.5) return t("employee.dashboard.prodMedium");
  return t("employee.dashboard.prodHigh");
}

function pendingTasksCount(tasks: Task[] | undefined) {
  if (!tasks) return 0;
  return tasks.filter((t) => !["DONE", "CLOSED"].includes(String(t.status).toUpperCase())).length;
}

function latestTrackerId(trackers: Tracker[] | undefined): string | null {
  if (!trackers || trackers.length === 0) return null;
  // Prefer latest processed so AI report exists; fallback to newest
  return trackers.find((t) => t.status === "PROCESSED")?.id ?? trackers[0].id;
}

export function EmployeeDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const [voiceState, setVoiceState] = useState<"idle" | "uploading" | "queued" | "error">("idle");
  const voiceInputRef = useRef<HTMLInputElement>(null);
  const [askText, setAskText] = useState("");
  const [openTrackerId, setOpenTrackerId] = useState<string | null>(null);

  const { data: trackers, isLoading: loadingTrackers } = useQuery({
    queryKey: ["dashboard", "submissions"],
    queryFn: () => getMySubmissions({ limit: 20 }),
  });

  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ["dashboard", "analytics", "me"],
    queryFn: () => getMyAnalytics(),
  });

  const { data: tasks, isLoading: loadingTasks } = useQuery({
    queryKey: ["dashboard", "tasks", "my"],
    queryFn: () => getMyTasks(),
  });

  const { data: alerts } = useQuery({
    queryKey: ["dashboard", "alerts", "my"],
    queryFn: getMyAlerts,
  });

  // Temporary debug logs (remove once stable)
  // eslint-disable-next-line no-console
  if (!loadingTasks) console.log("[dashboard] fetched tasks:", tasks);

  const latestId = useMemo(() => latestTrackerId(trackers), [trackers]);

  const { data: aiReport, isLoading: loadingAi } = useQuery({
    queryKey: ["dashboard", "ai-report", latestId],
    queryFn: () => getAiReport(latestId!),
    enabled: !!latestId,
  });

  const onPickVoice = async (file: File | null) => {
    if (!file) return;
    setVoiceState("uploading");
    try {
      await uploadVoice(file);
      setVoiceState("queued");
      // Let the user continue; transcription happens async
    } catch {
      setVoiceState("error");
    }
  };

  const suggestions = useMemo(() => {
    const ai = aiReport ?? null;
    if (!ai) return [];
    const blockers = ai.blockers ?? [];
    if (blockers.length === 0) return [t("employee.dashboard.suggestionNoBlocker")];
    return [t("employee.dashboard.suggestionB1"), t("employee.dashboard.suggestionB2")];
  }, [aiReport, t]);
  const pendingCount = useMemo(() => pendingTasksCount(tasks), [tasks]);
  const recent = (trackers ?? []).slice(0, 5);

  const { data: openTrackerDetail, isLoading: loadingOpenTracker } = useQuery({
    queryKey: ["dashboard", "tracker-detail", openTrackerId],
    queryFn: () => getTrackerById(openTrackerId!),
    enabled: !!openTrackerId,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">{t("employee.dashboard.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("employee.dashboard.subtitle")}</p>
      </div>

      {/* SECTION 1: TODAY SUMMARY */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("employee.dashboard.totalTrackers")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">
            {loadingTrackers ? t("employee.dashboard.ellipsis") : (trackers?.length ?? 0)}
          </p>
          <p className="mt-1 text-sm text-muted">{t("employee.dashboard.latestSubmissions")}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("employee.dashboard.productivity")}
          </p>
          <p className="mt-1 text-2xl font-semibold text-text">
            {loadingAnalytics
              ? t("employee.dashboard.ellipsis")
              : formatProductivity(analytics?.productivityScore, t)}
          </p>
          <p className="mt-1 text-sm text-muted">{t("employee.dashboard.fromRules")}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("employee.dashboard.tasksPending")}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <p className="text-2xl font-semibold text-text">
              {loadingTasks ? t("employee.dashboard.ellipsis") : pendingCount}
            </p>
            {!loadingTasks ? (
              <Badge tone={pendingCount > 0 ? "pending" : "success"}>
                {pendingCount > 0 ? t("employee.dashboard.pending") : t("employee.dashboard.clear")}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">{t("employee.dashboard.assignedToYou")}</p>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader
            title={t("employee.dashboard.alertsTitle")}
            subtitle={t("employee.dashboard.alertsSubtitle")}
          />
          {(alerts?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted">{t("employee.dashboard.noAlerts")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {alerts!.slice(0, 6).map((a) => {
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
          )}
        </Card>
      </section>

      {/* SECTION 2: QUICK ACTIONS */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t("employee.dashboard.quickTitle")}
            subtitle={t("employee.dashboard.quickSubtitle")}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => router.push("/tracker")}>
              {t("employee.dashboard.addTracker")}
            </Button>
          <input
            ref={voiceInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => onPickVoice(e.target.files?.[0] ?? null)}
          />
            <Button onClick={() => voiceInputRef.current?.click()} disabled={voiceState === "uploading"}>
              {voiceState === "uploading"
                ? t("employee.dashboard.transcribing")
                : voiceState === "queued"
                  ? t("employee.dashboard.voiceQueued")
                  : t("employee.dashboard.speakTracker")}
            </Button>
            <Button onClick={() => router.push("/chat")}>{t("employee.dashboard.askAI")}</Button>
          </div>
          {voiceState === "error" && (
            <p className="mt-2 text-sm text-danger">{t("employee.dashboard.voiceError")}</p>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("employee.dashboard.aiInsightsTitle")}
            subtitle={t("employee.dashboard.aiInsightsSubtitle")}
          />
          {!latestId && (
            <p className="text-sm text-muted">{t("employee.dashboard.submitForInsights")}</p>
          )}
          {latestId && loadingAi && (
            <div className="h-20 animate-pulse rounded bg-card" />
          )}
          {latestId && !loadingAi && !aiReport && (
            <p className="text-sm text-muted">{t("employee.dashboard.noAiReport")}</p>
          )}
          {aiReport && (
            <div className="space-y-3 text-sm">
              {aiReport.summary && <p className="text-text">{aiReport.summary}</p>}
              {aiReport.blockers?.length ? (
                <div>
                  <p className="font-medium text-text">{t("employee.dashboard.blockers")}</p>
                  <ul className="mt-1 list-inside list-disc text-muted">
                    {aiReport.blockers.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div>
                <p className="font-medium text-text">{t("employee.dashboard.suggestions")}</p>
                <ul className="mt-1 list-inside list-disc text-muted">
                  {suggestions.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* SECTION 4: MY TASKS */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t("employee.dashboard.myTasksTitle")}
            subtitle={t("employee.dashboard.myTasksSubtitle")}
          />
          <div className="max-h-[520px] overflow-y-auto pr-1">
            {loadingTasks ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded bg-card" />
                ))}
              </div>
            ) : (tasks?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted">{t("employee.dashboard.noTasks")}</p>
            ) : (
              <ul className="space-y-2">
                {tasks!.slice(0, 12).map((task) => (
                  <li
                    key={task.id}
                    className="rounded-lg border border-border bg-background/40 px-3 py-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text">{task.title}</p>
                        {task.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                            {task.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span>
                            {t("employee.dashboard.assignedBy")}{" "}
                            <span className="text-text">
                              {task.createdByUser?.name ?? task.createdByUser?.email ?? "—"}
                            </span>
                          </span>
                          {task.trackerId ? (
                            <>
                              <span className="text-muted">•</span>
                              <button
                                type="button"
                                className="text-primary hover:underline"
                                onClick={() => setOpenTrackerId(task.trackerId!)}
                              >
                                {t("employee.dashboard.viewTracker")}
                              </button>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-xs text-muted">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs text-muted">
                            {t("employee.dashboard.statusOpen")}
                          </span>
                          <Badge
                            tone={
                              String(task.status).toUpperCase() === "OPEN" ? "pending" : "neutral"
                            }
                          >
                            {String(task.status).toUpperCase()}
                          </Badge>
                        </div>
                        <p className="mt-1">
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}
                        </p>
                        <div className="mt-2 flex justify-end">
                          <Link href={`/task/${task.id}`}>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="border-success/30 text-success hover:bg-success/10"
                            >
                              {t("employee.dashboard.openThread")}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

      {/* SECTION 5: RECENT TRACKERS */}
        <Card>
          <CardHeader
            title={t("employee.dashboard.recentTitle")}
            subtitle={t("employee.dashboard.recentSubtitle")}
          />
          <RecentTrackers trackers={recent} isLoading={loadingTrackers} maxItems={5} />
        </Card>
      </section>

      {/* SECTION 6: CHAT ENTRY */}
      <section>
        <Card>
          <CardHeader
            title={t("employee.dashboard.chatCardTitle")}
            subtitle={t("employee.dashboard.chatCardSubtitle")}
          />
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={askText}
            onChange={(e) => setAskText(e.target.value)}
            placeholder={t("employee.dashboard.chatPlaceholder")}
            className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted outline-none focus:border-primary"
          />
          <Button variant="primary" onClick={() => router.push("/chat")}>
            {t("employee.dashboard.goToChat")}
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted">{t("employee.dashboard.chatTip")}</p>
        </Card>
      </section>

      {openTrackerId ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-text">
                  {t("employee.dashboard.relatedTracker")}
                </p>
                <p className="text-xs text-muted">{openTrackerId}</p>
              </div>
              <Button size="sm" onClick={() => setOpenTrackerId(null)}>
                {t("common.close")}
              </Button>
            </div>
            {loadingOpenTracker ? (
              <div className="mt-4 h-24 animate-pulse rounded bg-card" />
            ) : (
              <div className="mt-4 rounded-lg border border-border bg-background/40 p-3">
                <p className="whitespace-pre-wrap text-sm text-text">
                  {openTrackerDetail?.tracker?.content ?? "—"}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

