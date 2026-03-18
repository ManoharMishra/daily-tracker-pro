import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type Department = { id: string; name: string };

export async function listDepartments(): Promise<Department[]> {
  try {
    const res = await apiClient.get<Envelope<Department[]>>("/system/departments");
    return res.data?.data ?? [];
  } catch (e) {
    throw e;
  }
}

export async function createDepartment(name: string): Promise<Department> {
  try {
    const res = await apiClient.post<Envelope<Department>>("/system/departments", { name });
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

export type AiQuestionType = "TEXT" | "BLOCKER" | "NUMBER" | "NEXT";
export type AiQuestion = {
  id: string;
  question: string;
  questionEn?: string | null;
  questionHi?: string | null;
  order: number;
  type?: AiQuestionType;
};

export async function listTrackerQuestions(): Promise<AiQuestion[]> {
  try {
    const res = await apiClient.get<Envelope<any[]>>("/system/tracker-questions");
    const raw = res.data?.data ?? [];
    return raw.map((q) => ({
      id: q.id,
      question: q.question,
      questionEn: q.questionEn ?? q.question,
      questionHi: q.questionHi ?? "",
      order: q.order,
      type: q.type,
    }));
  } catch (e) {
    throw e;
  }
}

export async function createTrackerQuestion(payload: {
  question: string;
  questionEn?: string;
  questionHi?: string;
  order: number;
}): Promise<AiQuestion> {
  try {
    const res = await apiClient.post<Envelope<any>>("/system/tracker-questions", payload);
    const q = res.data.data!;
    return {
      id: q.id,
      question: q.question,
      questionEn: q.questionEn ?? q.question,
      questionHi: q.questionHi ?? "",
      order: q.order,
      type: q.type,
    };
  } catch (e) {
    throw e;
  }
}

export async function updateTrackerQuestion(
  id: string,
  payload: { question?: string; questionEn?: string; questionHi?: string; order?: number }
): Promise<AiQuestion> {
  try {
    const res = await apiClient.patch<Envelope<any>>(
      `/system/tracker-questions/${id}`,
      payload
    );
    const q = res.data.data!;
    return {
      id: q.id,
      question: q.question,
      questionEn: q.questionEn ?? q.question,
      questionHi: q.questionHi ?? "",
      order: q.order,
      type: q.type,
    };
  } catch (e) {
    throw e;
  }
}

export async function deleteTrackerQuestion(id: string): Promise<void> {
  try {
    await apiClient.delete(`/system/tracker-questions/${id}`);
  } catch (e) {
    throw e;
  }
}

export type TrackerTemplate = { id: string; templateText: string; updatedAt: string };

export async function getTrackerTemplate(): Promise<TrackerTemplate | null> {
  try {
    const res = await apiClient.get<Envelope<TrackerTemplate | null>>("/system/tracker-template");
    return res.data?.data ?? null;
  } catch (e) {
    throw e;
  }
}

export async function updateTrackerTemplate(templateText: string): Promise<TrackerTemplate> {
  try {
    const res = await apiClient.patch<Envelope<TrackerTemplate>>("/system/tracker-template", {
      templateText,
    });
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

export type AiConfig = {
  id: string;
  tone: string;
  summaryStyle: string;
  updatedAt: string;
};

export async function getAiConfig(): Promise<AiConfig | null> {
  try {
    const res = await apiClient.get<Envelope<AiConfig | null>>("/system/ai-config");
    return res.data?.data ?? null;
  } catch (e) {
    throw e;
  }
}

export async function updateAiConfig(payload: {
  tone?: string;
  summaryStyle?: string;
}): Promise<AiConfig> {
  try {
    const res = await apiClient.patch<Envelope<AiConfig>>("/system/ai-config", payload);
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

