"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getTrackerById } from "@services/trackerService";
import { getThread, postThreadMessage } from "@services/threadService";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { TrackerSummaryTable, type TrackerSummary } from "@components/TrackerSummaryTable";

export default function TrackerThreadPage() {
  const params = useParams<{ id: string }>();
  const trackerId = String(params?.id ?? "");
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const { data: trackerDetail } = useQuery({
    queryKey: ["tracker", "detail", trackerId],
    queryFn: () => getTrackerById(trackerId),
    enabled: !!trackerId,
  });

  const { data: thread, refetch } = useQuery({
    queryKey: ["thread", "tracker", trackerId],
    queryFn: () => getThread("tracker", trackerId),
    enabled: !!trackerId,
  });

  const send = useMutation({
    mutationFn: async () => postThreadMessage("tracker", trackerId, text),
    onSuccess: async () => {
      setText("");
      await refetch();
    },
  });

  const messages = thread?.messages ?? [];
  const tracker = trackerDetail?.tracker ?? null;

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [messages.length]);

  const summary: TrackerSummary | null = useMemo(() => {
    const answers = trackerDetail?.answers ?? [];

    // Prefer structured answers when available
    if (answers && answers.length > 0) {
      const byQuestion = new Map<string, string>();
      for (const row of answers) {
        const key = (row.question ?? "").toLowerCase();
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

    // Fallback: parse from raw tracker.content if structured data missing
    const content = trackerDetail?.tracker?.content ?? "";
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
  }, [trackerDetail]);

  const title = useMemo(() => {
    if (!tracker) return "Tracker thread";
    const who = tracker.author?.name ?? tracker.author?.email ?? tracker.authorId;
    return `Tracker · ${who}`;
  }, [tracker]);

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
        {tracker ? (
          <div className="space-y-3 text-sm text-muted">
            <p>
              <span className="text-text font-medium">Date:</span>{" "}
              {new Date(tracker.date).toLocaleDateString()} · {tracker.status}
            </p>
            {summary ? (
              <TrackerSummaryTable
                summary={{
                  ...summary,
                  time: summary.time ? `${summary.time}` : "—",
                }}
              />
            ) : (
              <pre className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-background/40 p-3 text-xs text-text">
                {tracker.content}
              </pre>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">Loading tracker…</p>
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

