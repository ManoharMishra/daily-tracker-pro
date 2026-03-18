"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getHierarchy, getSubmission, type HierarchyTreeNode } from "@services/managerService";
import { ApprovalButtons } from "./ApprovalButtons";
import { CommentBox } from "./CommentBox";
import { createTaskFromComment } from "@services/taskService";
import { useUIStore } from "@store/uiStore";
import { Button } from "@components/ui/Button";
import { Card } from "@components/ui/Card";
import { Badge } from "@components/ui/Badge";
import { useTranslation } from "react-i18next";

export function TrackerReviewPanel() {
  const searchParams = useSearchParams();
  const trackerId = searchParams.get("tracker");
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery({
    queryKey: ["manager", "submission", trackerId],
    queryFn: () => getSubmission(trackerId!),
    enabled: !!trackerId,
  });

  const { data: hierarchy } = useQuery({
    queryKey: ["managerHierarchy"],
    queryFn: getHierarchy,
  });

  const assignees = useMemo(() => {
    const tree = hierarchy?.tree ?? [];
    const out: Array<{ id: string; label: string }> = [];
    const stack: HierarchyTreeNode[] = [...(tree as any[])];
    const seen = new Set<string>();
    while (stack.length) {
      const n = stack.shift()!;
      if (!n || seen.has(n.id)) continue;
      seen.add(n.id);
      out.push({ id: n.id, label: n.name ?? n.email });
      stack.unshift(...(n.children ?? []));
    }
    return out;
  }, [hierarchy?.tree]);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskComment, setTaskComment] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDate, setDueDate] = useState<string>("");

  const createFromComment = useMutation({
    mutationFn: async () =>
      createTaskFromComment({
        trackerId: trackerId ?? "",
        comment: taskComment.trim(),
        assignedTo,
        dueDate: dueDate || undefined,
      }),
    onSuccess: async () => {
      addToast(t("manager.reviewPanel.createSuccess"), "success");
      setTaskModalOpen(false);
      await qc.invalidateQueries({ queryKey: ["dashboard", "tasks", "my"] });
    },
    onError: (e: any) =>
      addToast(e?.message ?? t("manager.reviewPanel.createError"), "error"),
  });

  const submission = data?.submission;
  const reviews = data?.reviews ?? [];
  const latestReviewComment =
    reviews.length > 0 ? reviews[reviews.length - 1]?.comment ?? "" : "";

  useEffect(() => {
    if (!submission || !trackerId) return;
    // keep defaults in sync with selected tracker
    setAssignedTo(submission.authorId);
    setTaskComment(latestReviewComment || "");
    setDueDate("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submission?.authorId, trackerId, latestReviewComment]);

  if (!trackerId) {
    return (
      <Card className="px-4 py-8 text-center text-muted">
        {t("manager.reviewPanel.emptyTitle")}
      </Card>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-4 text-sm text-danger">
        {t("manager.reviewPanel.loadError")}
      </div>
    );
  }

  if (isLoading || !data || !submission) {
    return (
      <Card className="px-4 py-8">
        <div className="h-32 animate-pulse rounded-lg bg-card" />
      </Card>
    );
  }

  return (
    <Card className="px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-text">
              {t("manager.reviewPanel.heading")}
            </h3>
            {trackerId ? (
              <Link
                href={`/tracker/${trackerId}`}
                className="inline-flex items-center rounded-md border border-success/50 bg-success/10 px-2.5 py-0.5 text-[0.7rem] font-medium text-success transition-colors hover:bg-success/15"
              >
                Open Thread
              </Link>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">
            {t("manager.reviewPanel.subtitle")}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setTaskModalOpen(true);
          }}
        >
          {t("manager.reviewPanel.convertButton")}
        </Button>
      </div>

      <div className="mt-3 space-y-2 text-sm text-muted">
        <p>
          <span className="text-muted">{t("manager.reviewPanel.author")}:</span>{" "}
          {submission.author?.name ?? submission.author?.email ?? submission.authorId}
        </p>
        <p>
          <span className="text-muted">{t("manager.reviewPanel.date")}:</span>{" "}
          {new Date(submission.date).toLocaleDateString()}
        </p>
        <p className="mt-2 whitespace-pre-wrap text-text">{submission.content}</p>
      </div>
      {submission.aiReport && (
        <div className="mt-4 rounded-lg border border-border bg-background/40 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.reviewPanel.aiSummary")}
          </p>
          <p className="mt-1 text-sm text-text">
            {submission.aiReport.summary ?? "—"}
          </p>
        </div>
      )}
      {reviews.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {t("manager.reviewPanel.reviews")}
          </p>
          <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
            {reviews.map((r) => (
              <div key={r.id} className="text-sm text-muted">
                <Badge
                  tone={r.status === "APPROVED" ? "success" : r.status === "REJECTED" ? "danger" : "pending"}
                >
                  {r.status}
                </Badge>{" "}
                {r.comment ? <span className="text-text">— {r.comment}</span> : null}
              </div>
            ))}
          </div>
        </div>
      )}
      <ApprovalButtons trackerId={trackerId} />
      <CommentBox trackerId={trackerId} />
      {taskModalOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-text">
                  {t("manager.reviewPanel.modalTitle")}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {t("manager.reviewPanel.modalSubtitle")}
                </p>
              </div>
              <Button size="sm" onClick={() => setTaskModalOpen(false)}>
                Close
              </Button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-sm font-medium text-text">
                  {t("manager.reviewPanel.commentLabel")}
                </label>
                <textarea
                  value={taskComment}
                  onChange={(e) => setTaskComment(e.target.value)}
                  rows={4}
                  className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted outline-none focus:border-primary"
                  placeholder={t("manager.reviewPanel.commentPlaceholder")}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-text">
                    {t("manager.reviewPanel.assignToLabel")}
                  </label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                  >
                    {/* always include tracker author */}
                    <option value={submission.authorId}>
                      {submission.author?.name ?? submission.author?.email ?? submission.authorId}
                    </option>
                    {assignees
                      .filter((a) => a.id !== submission.authorId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-text">
                    {t("manager.reviewPanel.dueDateLabel")}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button onClick={() => setTaskModalOpen(false)}>
                {t("manager.reviewPanel.cancel")}
              </Button>
              <Button
                variant="primary"
                disabled={!taskComment.trim() || createFromComment.isPending}
                onClick={() => createFromComment.mutate()}
              >
                {createFromComment.isPending
                  ? t("manager.reviewPanel.creating")
                  : t("manager.reviewPanel.create")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
