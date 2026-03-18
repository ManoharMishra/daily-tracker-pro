"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createTracker, TrackerVisibility } from "@services/trackerService";
import { useUIStore } from "@store/uiStore";
import { useAuthStore } from "@store/useAuthStore";
import { apiClient } from "@services/apiClient";
import { type AiQuestion } from "@services/systemService";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { useTranslation } from "react-i18next";
import { useSpeechRecognition } from "@hooks/useSpeechRecognition";
import { parseVoiceToAnswers } from "@services/VoiceParserService";

export type TrackerFormValues = {
  text: string;
  attachments: { name: string; size: number; type: string; data?: string }[];
};

const defaultValues: TrackerFormValues = {
  text: "",
  attachments: [],
};

const MAX_FILE_SIZE = 1024 * 1024; // 1MB for base64 inline

type TrackerFormProps = {
  onSubmitSuccess?: () => void;
  isSubmitting?: boolean;
};

const MIN_CONTENT_LENGTH = 3;

export function TrackerForm({
  onSubmitSuccess,
  isSubmitting: isSubmittingExternal = false,
}: TrackerFormProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<TrackerFormValues>(defaultValues);
  const [questions, setQuestions] = useState<AiQuestion[]>([]);
  const [templateText, setTemplateText] = useState<string>("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [availableUsers, setAvailableUsers] = useState<
    { id: string; email: string; name?: string | null; role?: string | null; managerId?: string | null }[]
  >([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [managerUserId, setManagerUserId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [error, setError] = useState<string | null>(null);
  const [isSubmittingLocal, setIsSubmittingLocal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shareBoxRef = useRef<HTMLDivElement>(null);
  const [listening, setListening] = useState(false);
  const { startListening } = useSpeechRecognition();
  const addToast = useUIStore((s) => s.addToast);
  const isSubmitting = isSubmittingExternal || isSubmittingLocal;
  const currentUserId = useAuthStore((s) => s.user?.id ?? null);

  useEffect(() => {
    let cancelled = false;
    async function loadMe() {
      try {
        const res = await apiClient.get<any>("/users/me");
        const me = res.data?.data ?? res.data;
        const mgrId = (me?.managerId as string | null | undefined) ?? null;
        if (!cancelled) setManagerUserId(mgrId);
      } catch {
        // ignore (best-effort)
      }
    }
    loadMe();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSystem() {
      setLoadingQuestions(true);
      try {
        const [q, t] = await Promise.all([
          apiClient.get<any>("/system/tracker-questions"),
          apiClient.get<any>("/system/tracker-template"),
        ]);
        if (cancelled) return;
        const rows: AiQuestion[] = Array.isArray(q.data) ? q.data : (q.data?.data ?? []);
        setQuestions(rows);
        const tpl = Array.isArray(t.data) ? null : (t.data?.data ?? t.data);
        setTemplateText(tpl?.templateText ?? "");
        const initial: Record<string, string> = {};
        for (const item of rows) initial[item.id] = "";
        setAnswers((prev) => ({ ...initial, ...prev }));
      } catch (e: any) {
        if (cancelled) return;
        setQuestions([]);
        setTemplateText("");
        setError(e?.message ? String(e.message) : t("employee.trackerForm.loadQuestionsError"));
      } finally {
        if (!cancelled) setLoadingQuestions(false);
      }
    }
    loadSystem();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadUsers() {
      try {
        const res = await apiClient.get<{
          success?: boolean;
          data?: {
            id: string;
            email: string;
            name?: string | null;
            role?: string | null;
            managerId?: string | null;
          }[];
        }>("/users");
        const list = res.data?.data ?? (res.data as any[] | undefined) ?? [];
        const filtered = list.filter((u) => {
          if (u.id === currentUserId) return false;
          const role = String(u.role ?? "").toUpperCase();
          if (role === "ADMIN") return false; // never list admins as share targets
          return true;
        });
        if (!cancelled) {
          setAvailableUsers(filtered);
        }
      } catch {
        // best-effort; ignore on error
      }
    }
    loadUsers();
    return () => {
      cancelled = true;
    };
  }, [currentUserId]);

  // Preselect immediate manager in share list (and keep it selected).
  useEffect(() => {
    if (!managerUserId) return;
    setSelectedUserIds((prev) => (prev.includes(managerUserId) ? prev : [managerUserId, ...prev]));
  }, [managerUserId]);

  // Close share dropdown on outside click
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!shareOpen) return;
      const el = shareBoxRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) setShareOpen(false);
    }
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [shareOpen]);

  const structured = useMemo(() => {
    const q = questions.slice().sort((a, b) => a.order - b.order);
    if (q.length === 0) return "";
    const haveAnswers = q.some((it) => (answers[it.id] ?? "").trim().length > 0);
    if (!haveAnswers) return "";

    if (templateText.trim()) {
      let out = templateText;
      q.forEach((it, idx) => {
        const token = `{{q${idx + 1}}}`;
        out = out.replaceAll(token, (answers[it.id] ?? "").trim());
      });
      return out.trim();
    }

    return q
      .map((it) => `${it.question}\n${(answers[it.id] ?? "").trim() || "—"}`)
      .join("\n\n")
      .trim();
  }, [answers, questions, templateText]);

  const orderedQuestions = useMemo(
    () => questions.slice().sort((a, b) => a.order - b.order),
    [questions]
  );

  useEffect(() => {
    // keep step index in bounds when questions load/change
    setStepIndex((i) => {
      if (orderedQuestions.length === 0) return 0;
      return Math.min(Math.max(i, 0), orderedQuestions.length - 1);
    });
  }, [orderedQuestions.length]);

  const missingRequired = useMemo(() => {
    return orderedQuestions.filter((it) => !(answers[it.id] ?? "").trim());
  }, [answers, questions]);

  const currentQuestion = orderedQuestions[stepIndex] ?? null;
  const currentAnswer = currentQuestion ? (answers[currentQuestion.id] ?? "") : "";
  const canGoNext = !!currentQuestion && currentAnswer.trim().length > 0;
  const isLastStep = orderedQuestions.length > 0 && stepIndex === orderedQuestions.length - 1;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setError(null);
    const newAttachments: TrackerFormValues["attachments"] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base = { name: file.name, size: file.size, type: file.type };
      if (file.size <= MAX_FILE_SIZE) {
        try {
          const data = await readFileAsBase64(file);
          newAttachments.push({ ...base, data });
        } catch {
          newAttachments.push(base);
        }
      } else {
        newAttachments.push(base);
      }
    }
    setValues((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...newAttachments],
    }));
    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setValues((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }));
  };

  const toggleSharedUser = (userId: string) => {
    if (managerUserId && userId === managerUserId) return; // manager is always shared
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (loadingQuestions) return;
    if (questions.length > 0 && missingRequired.length > 0) {
      setError(t("employee.trackerForm.answerAll"));
      return;
    }
    const content = structured;
    if (!content) {
      setError(t("employee.trackerForm.answerRequired"));
      return;
    }
    if (content.length < MIN_CONTENT_LENGTH) {
      setError(t("employee.trackerForm.minWords"));
      return;
    }
    setIsSubmittingLocal(true);
    try {
      const payload: {
        answers: { questionId: string; answer: string }[];
        clientSubmissionId?: string;
        date?: string;
        visibility?: TrackerVisibility;
        sharedWithUserIds?: string[];
      } = {
        answers: questions
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((q) => ({ questionId: q.id, answer: (answers[q.id] ?? "").trim() })),
      };

      payload.clientSubmissionId =
        (typeof crypto !== "undefined" && "randomUUID" in crypto
          ? (crypto as any).randomUUID()
          : String(Date.now())) + "";

      if (selectedUserIds.length > 0) {
        payload.visibility = "CUSTOM";
        payload.sharedWithUserIds = selectedUserIds;
      } else {
        payload.visibility = "MANAGER";
      }

      // send structured content as a fallback too (useful during rollout / debugging)
      const res = await createTracker({ ...(payload as any), content });
      setValues(defaultValues);
      setSelectedUserIds(managerUserId ? [managerUserId] : []);
      setShareOpen(false);
      addToast(
        res?.alreadySubmitted
          ? t("employee.trackerForm.alreadySubmitted", {
              manager: res?.managerLabel ?? t("employee.trackerForm.yourManager"),
            })
          : t("employee.trackerForm.submittedOk"),
        "success"
      );
      onSubmitSuccess?.();
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : t("employee.trackerForm.submitFailed");
      setError(message);
      addToast(message, "error");
    } finally {
      setIsSubmittingLocal(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl"
    >
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-text">
          {t("employee.trackerForm.submitDailyWork")}
        </h2>

        <div className="space-y-4">
          {loadingQuestions && (
          <div className="rounded-lg border border-border bg-background/40 p-3">
            <div className="h-20 animate-pulse rounded bg-card" />
          </div>
          )}
          {questions.length > 0 && (
          <div className="rounded-lg border border-border bg-background/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-text">
                  {t("employee.trackerForm.questionsTitle")}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {t("employee.trackerForm.questionsHint")}
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  className={`rounded-full px-2 py-0.5 ${
                    lang === "en" ? "bg-primary/10 text-text" : "text-muted"
                  }`}
                  onClick={() => setLang("en")}
                >
                  EN
                </button>
                <span className="text-muted">|</span>
                <button
                  type="button"
                  className={`rounded-full px-2 py-0.5 ${
                    lang === "hi" ? "bg-primary/10 text-text" : "text-muted"
                  }`}
                  onClick={() => setLang("hi")}
                >
                  हिंदी
                </button>
              </div>
            </div>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  {t("employee.trackerForm.questionOf", {
                    current: orderedQuestions.length === 0 ? 0 : stepIndex + 1,
                    total: orderedQuestions.length,
                  })}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                    disabled={isSubmitting || stepIndex === 0}
                  >
                    {t("employee.trackerForm.back")}
                  </Button>
                  {!isLastStep ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => setStepIndex((i) => Math.min(orderedQuestions.length - 1, i + 1))}
                      disabled={isSubmitting || !canGoNext}
                    >
                      {t("employee.trackerForm.next")}
                    </Button>
                  ) : null}
                </div>
              </div>

              {currentQuestion ? (
                <div className="space-y-1">
                  <label className="text-sm font-medium text-text">
                    {lang === "hi" && currentQuestion.questionHi?.trim()
                      ? currentQuestion.questionHi
                      : currentQuestion.questionEn?.trim() || currentQuestion.question}
                  </label>
                  {currentQuestion.type === "NUMBER" ? (
                    <input
                      type="number"
                      value={currentAnswer}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && canGoNext && !isLastStep) {
                          e.preventDefault();
                          setStepIndex((i) => Math.min(orderedQuestions.length - 1, i + 1));
                        }
                      }}
                      placeholder="0"
                      className="w-full rounded-lg border border-border bg-card px-3 py-2 text-text placeholder:text-muted outline-none focus:border-primary"
                      disabled={isSubmitting}
                    />
                  ) : (
                    <div className="space-y-2">
                      <textarea
                        rows={currentQuestion.type === "TEXT" ? 2 : 3}
                        value={currentAnswer}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          const meta = e.metaKey || e.ctrlKey;
                          if (e.key === "Enter" && meta && canGoNext && !isLastStep) {
                            e.preventDefault();
                            setStepIndex((i) =>
                              Math.min(orderedQuestions.length - 1, i + 1)
                            );
                          }
                        }}
                        placeholder={
                          lang === "hi" && currentQuestion.questionHi?.trim()
                            ? currentQuestion.questionHi
                            : currentQuestion.questionEn?.trim() || currentQuestion.question
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-text placeholder:text-muted outline-none focus:border-primary ${
                          currentQuestion.type === "BLOCKER"
                            ? "border-warning/40 bg-warning/10"
                            : "border-border bg-card"
                        }`}
                        disabled={isSubmitting}
                      />
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <button
                          type="button"
                          className="rounded-full border border-border bg-card px-2 py-1 text-base leading-none text-text hover:bg-background/80 disabled:opacity-60"
                          disabled={isSubmitting}
                          onClick={() =>
                            startListening({
                              onResult: (text) => {
                                const parsed = parseVoiceToAnswers(text);

                                // Map parsed fields to questions by label keywords
                                setAnswers((prev) => {
                                  const nextAnswers = { ...prev };
                                  orderedQuestions.forEach((q) => {
                                    const label =
                                      (lang === "hi"
                                        ? q.questionHi
                                        : q.questionEn || q.question
                                      )?.toLowerCase() ?? "";

                                    if (parsed.completed && /completed|किया|काम/i.test(label)) {
                                      nextAnswers[q.id] = nextAnswers[q.id]
                                        ? `${nextAnswers[q.id]} ${parsed.completed}`
                                        : parsed.completed;
                                    }
                                    if (
                                      parsed.blockers &&
                                      /(blocker|problem|issue|दिक्कत|रुकावट)/i.test(label)
                                    ) {
                                      nextAnswers[q.id] = nextAnswers[q.id]
                                        ? `${nextAnswers[q.id]} ${parsed.blockers}`
                                        : parsed.blockers;
                                    }
                                    if (
                                      parsed.time &&
                                      /(time|hours?|घंटे|duration)/i.test(label)
                                    ) {
                                      nextAnswers[q.id] = nextAnswers[q.id]
                                        ? `${nextAnswers[q.id]} ${parsed.time}`
                                        : parsed.time;
                                    }
                                    if (
                                      parsed.next &&
                                      /(next|tomorrow|कल|plan|planning)/i.test(label)
                                    ) {
                                      nextAnswers[q.id] = nextAnswers[q.id]
                                        ? `${nextAnswers[q.id]} ${parsed.next}`
                                        : parsed.next;
                                    }
                                  });

                                // Fallback: also append raw text to the current question
                                  if (!parsed.completed && !parsed.blockers && !parsed.time && !parsed.next) {
                                    nextAnswers[currentQuestion.id] = nextAnswers[currentQuestion.id]
                                      ? `${nextAnswers[currentQuestion.id]} ${text}`
                                      : text;
                                  }

                                  return nextAnswers;
                                });
                              },
                              onStart: () => setListening(true),
                              onEnd: () => setListening(false),
                              lang: lang === "hi" ? "hi-IN" : "en-IN",
                            })
                          }
                          aria-label="Start voice input"
                        >
                          🎤
                        </button>
                        {listening && <span>Listening...</span>}
                      </div>
                    </div>
                  )}
                  {!currentAnswer.trim() && (
                    <p className="text-xs text-warning">{t("employee.trackerForm.required")}</p>
                  )}
                  <p className="text-[0.7rem] text-muted">{t("employee.trackerForm.tipKeys")}</p>
                </div>
              ) : null}
            </div>
            {structured && (
              <div className="mt-3 rounded-lg border border-border bg-background/40 p-3">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  {t("employee.trackerForm.preview")}
                </p>
                <pre className="mt-2 whitespace-pre-wrap text-xs text-text">{structured}</pre>
              </div>
            )}
          </div>
          )}
          {!loadingQuestions && questions.length === 0 && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-3">
            <p className="text-sm font-medium text-text">
              {t("employee.trackerForm.noQuestionsTitle")}
            </p>
            <p className="mt-1 text-xs text-muted">
              {t("employee.trackerForm.noQuestionsHint")}{" "}
              <span className="text-text">{t("employee.trackerForm.aiConfig")}</span>.
            </p>
          </div>
          )}

          {/* Removed free-text textarea: structured Q&A only */}

          <div>
          <label className="mb-1 block text-sm font-medium text-text">
            {t("employee.trackerForm.attachments")}
          </label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSubmitting}
          >
            {t("employee.trackerForm.chooseFiles")}
          </Button>
          {values.attachments.length > 0 && (
            <ul className="mt-2 space-y-1">
              {values.attachments.map((a, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded bg-background/40 px-2 py-1 text-sm text-muted"
                >
                  <span className="truncate">
                    {a.name} ({(a.size / 1024).toFixed(1)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(i)}
                    className="ml-2 text-muted hover:text-danger"
                    aria-label="Remove"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
          <p className="text-sm font-medium text-text">{t("employee.trackerForm.sharing")}</p>
          <p className="text-xs text-muted">{t("employee.trackerForm.sharingHint")}</p>
          <div className="mt-2" ref={shareBoxRef}>
            <p className="text-xs font-medium text-text">{t("employee.trackerForm.shareWith")}</p>
            <div className="relative mt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShareOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-sm text-text transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
              >
                <span className="truncate">
                  {(() => {
                    const selectedExtras = selectedUserIds.filter((id) => id !== managerUserId);
                    if (selectedExtras.length === 0)
                      return t("employee.trackerForm.selectPeople");
                    return t("employee.trackerForm.selectedCount", {
                      count: selectedExtras.length,
                    });
                  })()}
                </span>
                <span className="text-xs text-muted">{shareOpen ? "▲" : "▼"}</span>
              </button>

              {shareOpen ? (
                <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-border bg-background shadow-lg">
                  <div className="max-h-64 overflow-y-auto p-2">
                    {managerUserId ? (
                      <div className="mb-2 rounded-md border border-dashed border-border bg-card px-2 py-2 text-xs text-text">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">
                            {t("employee.trackerForm.managerAlways")}
                          </span>
                          <input
                            type="checkbox"
                            checked
                            readOnly
                            className="h-3.5 w-3.5 rounded border-border bg-card text-primary"
                          />
                        </div>
                      </div>
                    ) : null}

                    {availableUsers.length === 0 ? (
                      <p className="px-2 py-2 text-xs text-muted">
                        {t("employee.trackerForm.noUsersFound")}
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {availableUsers.map((u) => {
                          const isManager = managerUserId && u.id === managerUserId;
                          const label = `${u.name ?? t("common.unnamed")} (${u.email})`;
                          return (
                            <label
                              key={u.id}
                              className={`flex items-center justify-between gap-2 rounded px-2 py-1 text-xs ${
                                isManager
                                  ? "opacity-60"
                                  : "text-text hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              <span className="min-w-0 truncate">{label}</span>
                              <input
                                type="checkbox"
                                className="h-3.5 w-3.5 rounded border-border bg-card text-primary"
                                checked={selectedUserIds.includes(u.id) || !!isManager}
                                onChange={() => toggleSharedUser(u.id)}
                                disabled={isSubmitting || !!isManager}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
            </div>
          </div>

          {error && (
          <p className="rounded bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <Button
            type="submit"
            disabled={
              isSubmitting ||
              loadingQuestions ||
              (questions.length > 0 && missingRequired.length > 0) ||
              (questions.length > 0 && !isLastStep)
            }
            variant="primary"
            className="w-full"
          >
            {isSubmitting
              ? t("employee.trackerForm.submitting")
              : loadingQuestions
                ? t("common.loading")
                : questions.length > 0 && !isLastStep
                  ? t("employee.trackerForm.completeToSubmit")
                  : questions.length > 0 && missingRequired.length > 0
                    ? t("employee.trackerForm.answerRequiredBtn")
                    : t("tracker.submit")}
          </Button>
        </div>
      </Card>
    </form>
  );
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        const base64 = result.split(",")[1];
        resolve(base64 ?? "");
      } else {
        reject(new Error("Failed to read file"));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
