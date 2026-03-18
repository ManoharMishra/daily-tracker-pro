"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllUsers, updateUser, type UserRow } from "@services/userService";
import {
  createDepartment,
  createTrackerQuestion,
  deleteTrackerQuestion,
  getAiConfig,
  getTrackerTemplate,
  listDepartments,
  listTrackerQuestions,
  updateAiConfig,
  updateTrackerQuestion,
  updateTrackerTemplate,
} from "@services/systemService";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function AdminDashboard() {
  const qc = useQueryClient();
  const today = toISODate(new Date());

  // Departments
  const [newDepartmentName, setNewDepartmentName] = useState("");

  // Tracker questions builder
  const [newQuestionText, setNewQuestionText] = useState("");

  // Template + AI config
  const [templateDraft, setTemplateDraft] = useState("");
  const [toneDraft, setToneDraft] = useState("formal");
  const [summaryStyleDraft, setSummaryStyleDraft] = useState("concise");

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => getAllUsers(),
  });

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["admin", "departments"],
    queryFn: () => listDepartments(),
  });

  const { data: questions = [] } = useQuery({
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

  // hydrate drafts when server values load
  useMemo(() => {
    if (template && templateDraft === "") setTemplateDraft(template.templateText);
    if (aiConfig) {
      setToneDraft(aiConfig.tone ?? "formal");
      setSummaryStyleDraft(aiConfig.summaryStyle ?? "concise");
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, aiConfig]);

  const saveUser = useMutation({
    mutationFn: async (payload: {
      id: string;
      role?: string;
      managerId?: string | null;
      departmentId?: string | null;
    }) =>
      updateUser(payload.id, {
        role: payload.role,
        managerId: payload.managerId,
        departmentId: payload.departmentId,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  const overview = useMemo(() => {
    const totalUsers = users.length;
    const totalManagers = users.filter((u) => u.role === "MANAGER").length;
    const totalEmployees = users.filter((u) => u.role === "EMPLOYEE").length;
    return { totalUsers, totalManagers, totalEmployees };
  }, [users]);

  const managersForDropdown = useMemo(() => {
    return users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN");
  }, [users]);

  const createDept = useMutation({
    mutationFn: async (name: string) => createDepartment(name),
    onSuccess: async () => {
      setNewDepartmentName("");
      await qc.invalidateQueries({ queryKey: ["admin", "departments"] });
    },
  });

  const addQuestion = useMutation({
    mutationFn: async (payload: { question: string; order: number }) => createTrackerQuestion(payload),
    onSuccess: async () => {
      setNewQuestionText("");
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-questions"] });
    },
  });

  const editQuestion = useMutation({
    mutationFn: async (payload: { id: string; question?: string; order?: number }) =>
      updateTrackerQuestion(payload.id, { question: payload.question, order: payload.order }),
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
    mutationFn: async (text: string) => updateTrackerTemplate(text),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "tracker-template"] });
    },
  });

  const saveAiConfig = useMutation({
    mutationFn: async () => updateAiConfig({ tone: toneDraft, summaryStyle: summaryStyleDraft }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "ai-config"] });
    },
  });

  return (
    <div className="space-y-6">
      {/* SECTION 1: SYSTEM OVERVIEW */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Total users</p>
          <p className="mt-1 text-2xl font-semibold text-text">{overview.totalUsers}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Managers</p>
          <p className="mt-1 text-2xl font-semibold text-text">{overview.totalManagers}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Employees</p>
          <p className="mt-1 text-2xl font-semibold text-text">{overview.totalEmployees}</p>
        </div>
      </section>

      {/* SECTION 2: USER MANAGEMENT */}
      <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">User management</h2>
          {loadingUsers && <p className="text-xs text-muted">Loading users…</p>}
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Manager</th>
                <th className="px-3 py-2">Department</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="text-text">
                  <td className="px-3 py-2">{u.name ?? "—"}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="px-3 py-2">
                    <select
                      className="rounded-md border border-border bg-background/40 px-2 py-1 text-xs text-text"
                      value={u.role ?? "EMPLOYEE"}
                      onChange={(e) => saveUser.mutate({ id: u.id, role: e.target.value })}
                      disabled={saveUser.isPending}
                    >
                      <option value="EMPLOYEE">EMPLOYEE</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="w-56 rounded-md border border-border bg-background/40 px-2 py-1 text-xs text-text"
                      value={u.managerId ?? ""}
                      onChange={(e) =>
                        saveUser.mutate({
                          id: u.id,
                          managerId: e.target.value ? e.target.value : null,
                        })
                      }
                      disabled={saveUser.isPending}
                    >
                      <option value="">(none)</option>
                      {managersForDropdown
                        .filter((m) => m.id !== u.id)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name ?? m.email}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="w-44 rounded-md border border-border bg-background/40 px-2 py-1 text-xs text-text"
                      value={u.departmentId ?? ""}
                      onChange={(e) =>
                        saveUser.mutate({
                          id: u.id,
                          departmentId: e.target.value ? e.target.value : null,
                        })
                      }
                      disabled={saveUser.isPending || loadingDepts}
                    >
                      <option value="">(none)</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className="rounded-md border border-border bg-background/40 px-2 py-1 text-xs font-medium text-text hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      onClick={() => qc.invalidateQueries({ queryKey: ["admin", "users"] })}
                    >
                      Refresh
                    </button>
                  </td>
                </tr>
              ))}
              {!loadingUsers && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-3 text-sm text-muted">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: DEPARTMENT MANAGEMENT */}
      <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Department management</h2>
          {loadingDepts && <p className="text-xs text-slate-500">Loading departments…</p>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={newDepartmentName}
            onChange={(e) => setNewDepartmentName(e.target.value)}
            placeholder="New department name"
            className="w-64 rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
          />
          <button
            type="button"
            className="rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-60"
            onClick={() => createDept.mutate(newDepartmentName)}
            disabled={!newDepartmentName.trim() || createDept.isPending}
          >
            Create
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {departments.map((d) => (
            <span key={d.id} className="rounded-full border border-slate-700 bg-slate-900/30 px-3 py-1 text-xs text-slate-200">
              {d.name}
            </span>
          ))}
          {!loadingDepts && departments.length === 0 && (
            <p className="text-sm text-slate-500">No departments yet.</p>
          )}
        </div>
      </section>

      {/* SECTION 4: TRACKER QUESTIONS */}
      <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Tracker questions</h2>
          <p className="text-xs text-slate-500">These power the employee tracker form.</p>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={newQuestionText}
            onChange={(e) => setNewQuestionText(e.target.value)}
            placeholder="Add a new question…"
            className="w-full rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 md:w-[520px]"
          />
          <button
            type="button"
            className="rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-60"
            onClick={() => addQuestion.mutate({ question: newQuestionText, order: questions.length + 1 })}
            disabled={!newQuestionText.trim() || addQuestion.isPending}
          >
            Add
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {questions.map((q) => (
            <div key={q.id} className="rounded-lg border border-slate-700/60 bg-slate-900/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className="w-12 rounded-md border border-slate-700 bg-slate-900/40 px-2 py-1 text-xs text-slate-100"
                  type="number"
                  value={q.order}
                  onChange={(e) => editQuestion.mutate({ id: q.id, order: Number(e.target.value) })}
                />
                <input
                  className="flex-1 rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100"
                  value={q.question}
                  onChange={(e) => editQuestion.mutate({ id: q.id, question: e.target.value })}
                />
                <button
                  type="button"
                  className="rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-500 disabled:opacity-60"
                  onClick={() => removeQuestion.mutate(q.id)}
                  disabled={removeQuestion.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {questions.length === 0 && (
            <p className="text-sm text-slate-500">No questions yet.</p>
          )}
        </div>
      </section>

      {/* SECTION 5: TRACKER TEMPLATE */}
      <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Tracker template</h2>
          <button
            type="button"
            className="rounded-md bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-60"
            onClick={() => saveTemplate.mutate(templateDraft)}
            disabled={saveTemplate.isPending}
          >
            Save template
          </button>
        </div>
        <textarea
          className="mt-3 w-full rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
          rows={6}
          value={templateDraft}
          onChange={(e) => setTemplateDraft(e.target.value)}
          placeholder={`Example:\nCompleted:\nBlockers:\nTime Spent:\nNext Plan:`}
        />
      </section>

      {/* SECTION 6: BASIC AI CONFIG */}
      <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">AI configuration</h2>
          <button
            type="button"
            className="rounded-md bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-60"
            onClick={() => saveAiConfig.mutate()}
            disabled={saveAiConfig.isPending}
          >
            Save config
          </button>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Tone</p>
            <select
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100"
              value={toneDraft}
              onChange={(e) => setToneDraft(e.target.value)}
            >
              <option value="formal">formal</option>
              <option value="informal">informal</option>
            </select>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Summary style</p>
            <select
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-100"
              value={summaryStyleDraft}
              onChange={(e) => setSummaryStyleDraft(e.target.value)}
            >
              <option value="concise">concise</option>
              <option value="detailed">detailed</option>
              <option value="bullet">bullet</option>
            </select>
          </div>
        </div>
      </section>
    </div>
  );
}

