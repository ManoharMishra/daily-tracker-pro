"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminGuard } from "@components/admin/AdminGuard";
import {
  createTrackerQuestion,
  deleteTrackerQuestion,
  getAiConfig,
  getTrackerTemplate,
  listTrackerQuestions,
  updateAiConfig,
  updateTrackerQuestion,
  updateTrackerTemplate,
  type AiQuestion,
} from "@services/systemService";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";

export default function AdminAiConfigPage() {
  const qc = useQueryClient();

  const { data: questions = [] } = useQuery<AiQuestion[]>({
    queryKey: ["admin", "tracker-questions"],
    queryFn: () => listTrackerQuestions(),
  });
  const { data: template } = useQuery({
    queryKey: ["admin", "tracker-template"],
    queryFn: () => getTrackerTemplate(),
  });
  const { data: aiConfig } = useQuery({
    queryKey: ["admin", "ai-config"],
    queryFn: () => getAiConfig(),
  });

  const [newQuestionEn, setNewQuestionEn] = useState("");
  const [newQuestionHi, setNewQuestionHi] = useState("");
  const [templateDraft, setTemplateDraft] = useState("");
  const [toneDraft, setToneDraft] = useState("formal");
  const [summaryStyleDraft, setSummaryStyleDraft] = useState("concise");

  useMemo(() => {
    if (template && templateDraft === "") setTemplateDraft(template.templateText);
    if (aiConfig) {
      setToneDraft(aiConfig.tone ?? "formal");
      setSummaryStyleDraft(aiConfig.summaryStyle ?? "concise");
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, aiConfig]);

  const addQuestion = useMutation({
    mutationFn: async () =>
      createTrackerQuestion({
        question: newQuestionEn,
        questionEn: newQuestionEn,
        questionHi: newQuestionHi,
        order: questions.length + 1,
      }),
    onSuccess: async () => {
      setNewQuestionEn("");
      setNewQuestionHi("");
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-questions"] });
    },
  });
  const editQuestion = useMutation({
    mutationFn: async (payload: {
      id: string;
      question?: string;
      questionEn?: string;
      questionHi?: string;
      order?: number;
    }) =>
      updateTrackerQuestion(payload.id, {
        question: payload.question,
        questionEn: payload.questionEn,
        questionHi: payload.questionHi,
        order: payload.order,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-questions"] });
    },
  });
  const removeQuestion = useMutation({
    mutationFn: async (id: string) => deleteTrackerQuestion(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-questions"] });
    },
  });

  const saveTemplate = useMutation({
    mutationFn: async () => updateTrackerTemplate(templateDraft),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-template"] });
    },
  });

  const saveConfig = useMutation({
    mutationFn: async () => updateAiConfig({ tone: toneDraft, summaryStyle: summaryStyleDraft }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "ai-config"] });
    },
  });

  const reorder = (id: string, dir: -1 | 1) => {
    const sorted = questions.slice().sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((q) => q.id === id);
    const other = sorted[idx + dir];
    if (!other) return;
    // swap order values
    editQuestion.mutate({ id, order: other.order });
    editQuestion.mutate({ id: other.id, order: sorted[idx].order });
  };

  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">AI Config</h1>
          <p className="mt-1 text-sm text-muted">Control tracker structure and AI behavior.</p>
        </div>

        <Card className="p-6">
          <CardHeader title="Tracker questions" subtitle="Define the questions employees answer each day." />
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              value={newQuestionEn}
              onChange={(e) => setNewQuestionEn(e.target.value)}
              placeholder="Question (English)…"
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted md:w-[520px]"
            />
            <input
              value={newQuestionHi}
              onChange={(e) => setNewQuestionHi(e.target.value)}
              placeholder="प्रश्न (हिंदी)…"
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted md:w-[520px]"
            />
            <Button
              variant="primary"
              onClick={() => addQuestion.mutate()}
              disabled={!newQuestionEn.trim() || addQuestion.isPending}
            >
              Add
            </Button>
          </div>

          <div className="mt-3 space-y-2">
            {questions
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((q) => (
                <div key={q.id} className="rounded-lg border border-border bg-background/40 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => reorder(q.id, -1)}>↑</Button>
                    <Button size="sm" onClick={() => reorder(q.id, 1)}>↓</Button>
                    <span className="w-10 text-xs text-muted">#{q.order}</span>
                    <div className="flex-1 space-y-1">
                      <input
                        className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                        value={q.questionEn ?? q.question}
                        onChange={(e) =>
                          editQuestion.mutate({
                            id: q.id,
                            question: e.target.value,
                            questionEn: e.target.value,
                          })
                        }
                        placeholder="Question (English)…"
                      />
                      <input
                        className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                        value={q.questionHi ?? ""}
                        onChange={(e) =>
                          editQuestion.mutate({
                            id: q.id,
                            questionHi: e.target.value,
                          })
                        }
                        placeholder="प्रश्न (हिंदी)…"
                      />
                    </div>
                    <Button
                      variant="danger"
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Are you sure you want to delete this question?"
                        );
                        if (!confirmed) return;
                        removeQuestion.mutate(q.id);
                      }}
                      disabled={removeQuestion.isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            {questions.length === 0 && <p className="text-sm text-muted">No questions yet.</p>}
          </div>
        </Card>

        <Card className="p-6">
          <CardHeader
            title="Tracker template"
            subtitle="How answers are formatted into a tracker entry."
            right={
              <Button variant="primary" size="sm" onClick={() => saveTemplate.mutate()} disabled={saveTemplate.isPending}>
                Save
              </Button>
            }
          />
          <textarea
            className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
            rows={6}
            value={templateDraft}
            onChange={(e) => setTemplateDraft(e.target.value)}
            placeholder={`Completed:\n{{q1}}\n\nBlockers:\n{{q2}}\n\nTime Spent:\n{{q3}}\n\nNext Plan:\n{{q4}}`}
          />
        </Card>

        <Card className="p-6">
          <CardHeader
            title="Basic AI behavior"
            subtitle="Adjust tone and summary style."
            right={
              <Button variant="primary" size="sm" onClick={() => saveConfig.mutate()} disabled={saveConfig.isPending}>
                Save
              </Button>
            }
          />
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Tone</p>
              <select
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                value={toneDraft}
                onChange={(e) => setToneDraft(e.target.value)}
              >
                <option value="formal">formal</option>
                <option value="informal">informal</option>
              </select>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Summary style</p>
              <select
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                value={summaryStyleDraft}
                onChange={(e) => setSummaryStyleDraft(e.target.value)}
              >
                <option value="concise">concise</option>
                <option value="detailed">detailed</option>
                <option value="bullet">bullet</option>
              </select>
            </div>
          </div>
        </Card>
      </div>
    </AdminGuard>
  );
}

