"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getTaskById } from "@services/taskService";
import { getThread, postThreadMessage } from "@services/threadService";
import { updateTaskStatus } from "@services/taskStatusService";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";
import { useAuthStore } from "@store/useAuthStore";
import { TrackerSummaryTable, type TrackerSummary } from "@components/TrackerSummaryTable";

export default function TaskThreadPage() {
  const params = useParams<{ id: string }>();
  const taskId = String(params?.id ?? "");
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((s) => s.user);

  const { data: task, refetch: refetchTask } = useQuery({
    queryKey: ["task", "detail", taskId],
    queryFn: () => getTaskById(taskId),
    enabled: !!taskId,
  });

  const { data: thread, refetch } = useQuery({
    queryKey: ["thread", "task", taskId],
    queryFn: () => getThread("task", taskId),
    enabled: !!taskId,
  });

  const send = useMutation({
    mutationFn: async () => postThreadMessage("task", taskId, text),
    onSuccess: async () => {
      setText("");
      await refetch();
    },
  });

  const closeTask = useMutation({
    mutationFn: async () => updateTaskStatus(taskId, "CLOSED"),
    onSuccess: async () => {
      await refetchTask();
    },
  });

  const setStatus = useMutation({
    mutationFn: async (status: string) => updateTaskStatus(taskId, status),
    onSuccess: async () => {
      await refetchTask();
    },
  });

  const messages = thread?.messages ?? [];
  const st = String(task?.status ?? "").toUpperCase();
  const isAssignee = !!user?.id && task?.assignedToUserId === user.id;
  const isManager = user?.role === "MANAGER" || user?.role === "ADMIN";

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [messages.length]);

  const title = useMemo(() => {
    if (!task) return "Task thread";
    return `Task · ${task.title}`;
  }, [task]);

  const summary: TrackerSummary | null = useMemo(() => {
    const tracker = task?.tracker as any;
    const answers = tracker?.answers as
      | Array<{ questionId: string; question?: { question: string }; answer: string }>
      | undefined;
    if (answers && answers.length > 0) {
      const byQuestion = new Map<string, string>();
      for (const row of answers) {
        const key = (row.question?.question ?? "").toLowerCase();
        if (!key) continue;
        byQuestion.set(key, row.answer ?? "");
      }

      const first = (needle: string): string =>
        byQuestion.get(needle.toLowerCase()) ??
        Array.from(byQuestion.entries()).find(([k]) => k.includes(needle.toLowerCase()))?.[1] ??
        "";

      return {
        completed: first("completed"),
        blockers: first("blocker"),
        time: first("time"),
        next: first("next"),
      };
    }

    // Fallback: parse from raw tracker content if structured answers missing
    const content = tracker?.content as string | undefined;
    if (!content) return null;
    const getFromContent = (label: string) => {
      const re = new RegExp(`${label}\\s*:\\s*(.+)`, "i");
      const match = content.match(re);
      return match ? match[1].trim() : "";
    };

    return {
      completed: getFromContent("Completed"),
      blockers: getFromContent("Blockers?"),
      time: getFromContent("Time"),
      next: getFromContent("Next"),
    };
  }, [task]);

  const inlineSummary = useMemo(() => {
    if (!summary) return "";
    const parts: string[] = [];
    if (summary.completed) parts.push(summary.completed);
    if (summary.blockers) parts.push(`Blockers: ${summary.blockers}`);
    if (summary.time) parts.push(`Time: ${summary.time}`);
    return parts.join(" · ");
  }, [summary]);

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <CardHeader
          title={title}
          subtitle={inlineSummary || "Conversation thread"}
        />
        {task ? (
          <div className="text-sm text-muted space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">Status:</span>
              <Badge
                tone={
                  st === "OPEN"
                    ? "pending"
                    : st === "IN_PROGRESS"
                      ? "info"
                      : st === "DONE"
                        ? "success"
                        : st === "CLOSED"
                          ? "neutral"
                          : "neutral"
                }
              >
                {st}
              </Badge>
              {task.dueDate ? (
                <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
              ) : (
                <span>Due: —</span>
              )}
              {isAssignee && st === "OPEN" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={setStatus.isPending}
                  onClick={() => setStatus.mutate("IN_PROGRESS")}
                >
                  Start
                </Button>
              ) : null}
              {isAssignee && st === "IN_PROGRESS" ? (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={setStatus.isPending}
                  onClick={() => setStatus.mutate("DONE")}
                >
                  Mark resolved
                </Button>
              ) : null}
              {isAssignee && st === "DONE" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={setStatus.isPending}
                  onClick={() => setStatus.mutate("OPEN")}
                >
                  Reopen
                </Button>
              ) : null}
              {isManager && st !== "CLOSED" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={closeTask.isPending}
                  onClick={() => closeTask.mutate()}
                >
                  Mark closed
                </Button>
              ) : null}
            </div>
            {summary ? (
              <TrackerSummaryTable
                summary={{
                  ...summary,
                  time: summary.time ? `${summary.time}` : "—",
                }}
              />
            ) : task.description ? (
              <pre className="whitespace-pre-wrap rounded-lg border border-border bg-background/40 p-3 text-xs text-text">
                {task.description}
              </pre>
            ) : (
              <p className="text-sm text-muted">No description.</p>
            )}
            <p className="text-xs text-muted">
              Assigned by{" "}
              <span className="text-text">
                {task.createdByUser?.name ?? task.createdByUser?.email ?? "—"}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted">Loading task…</p>
        )}
      </Card>

      <Card className="p-0">
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto space-y-3 p-4">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No messages yet.</p>
          ) : (
            messages.map((m, i) => (
              <div key={i} className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-baseline justify-between gap-3">
                  <b className="text-sm text-text">{m.user.name ?? m.user.email}</b>
                  <span className="text-xs text-muted">
                    {new Date(m.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-text">{m.content}</p>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-border p-4">
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message…"
              className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!text.trim()) return;
                  send.mutate();
                }
              }}
              disabled={send.isPending}
            />
            <Button
              variant="primary"
              disabled={!text.trim() || send.isPending}
              onClick={() => send.mutate()}
            >
              Send
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

