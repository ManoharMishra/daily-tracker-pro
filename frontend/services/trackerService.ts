import { apiClient } from "./apiClient";

export type TrackerStatus = "PENDING_AI" | "PROCESSED" | "FAILED";

export type TrackerVisibility = "PRIVATE" | "MANAGER" | "CUSTOM";

export type Tracker = {
  id: string;
  authorId: string;
  content: string;
  visibility?: TrackerVisibility;
  status: TrackerStatus;
  date: string;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    email: string;
    name?: string | null;
  };
};

export type TrackerAnswerRow = {
  questionId: string;
  question: string | null;
  order: number | null;
  answer: string;
};

export type TrackerDetailResponse = {
  tracker: Tracker & {
    answers?: Array<{
      questionId: string;
      answer: string;
      question?: { id: string; question: string; order: number };
    }>;
  } | null;
  answers: TrackerAnswerRow[];
};

/** @deprecated Use Tracker */
export type Submission = Tracker;

type Envelope<T> = { success: boolean; data: T };

export type CreateTrackerPayload = {
  content?: string;
  clientSubmissionId?: string;
  answers?: { questionId: string; answer: string }[];
  date?: string;
  visibility?: TrackerVisibility;
  sharedWithUserIds?: string[];
};

export type TrackerComment = {
  id: string;
  trackerId: string;
  userId: string;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name?: string | null;
  };
};

export type AiReport = {
  id: string;
  trackerId: string;
  summary: string | null;
  productivity: string | null;
  tasksCompleted: string[];
  blockers: string[];
  createdAt: string;
  updatedAt: string;
};

export async function getMyTrackers(params?: {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
}): Promise<Tracker[]> {
  try {
    const res = await apiClient.get<Envelope<Tracker[]>>("/tracker/my", { params });
    return res.data.data ?? [];
  } catch (e) {
    throw e;
  }
}

/** My trackers (alias for getMyTrackers). */
export async function getMySubmissions(params?: {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
}): Promise<Tracker[]> {
  return getMyTrackers(params);
}

export async function getSharedWithMe(params?: {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
}): Promise<Tracker[]> {
  try {
    const res = await apiClient.get<Envelope<Tracker[]>>("/tracker/shared-with-me", { params });
    return res.data.data ?? [];
  } catch (e) {
    throw e;
  }
}

export async function getAllTrackers(params?: {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
  authorId?: string;
}): Promise<Tracker[]> {
  try {
    const res = await apiClient.get<Envelope<Tracker[]>>("/tracker/all", { params });
    return res.data.data ?? [];
  } catch (e) {
    throw e;
  }
}

export async function createTracker(
  payload: CreateTrackerPayload
): Promise<{
  id: string;
  status: TrackerStatus;
  alreadySubmitted?: boolean;
  managerLabel?: string | null;
}> {
  try {
    const res = await apiClient.post<
      Envelope<{
        id: string;
        status: TrackerStatus;
        alreadySubmitted?: boolean;
        managerLabel?: string | null;
      }>
    >("/tracker/create", payload);
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

export async function addComment(
  trackerId: string,
  comment: string
): Promise<TrackerComment> {
  try {
    const res = await apiClient.post<Envelope<TrackerComment>>("/tracker/comment", {
      trackerId,
      comment,
    });
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

export async function getTrackerById(trackerId: string): Promise<TrackerDetailResponse> {
  try {
    const res = await apiClient.get<Envelope<TrackerDetailResponse>>(`/tracker/${trackerId}`);
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

export async function getAiReport(
  trackerId: string
): Promise<AiReport | null> {
  try {
    const res = await apiClient.get<Envelope<AiReport | null>>(`/ai-reports/${trackerId}`);
    return res.data.data ?? null;
  } catch (e) {
    throw e;
  }
}

export type SubmitDailyUpdatePayload = {
  content: string;
  date?: string;
  visibility?: TrackerVisibility;
};

/** Submit daily work update (uses today's date if date not provided). */
export async function submitDailyUpdate(
  payload: SubmitDailyUpdatePayload
): Promise<{ id: string; status: TrackerStatus }> {
  const date = payload.date ?? new Date().toISOString().slice(0, 10);
  return createTracker({
    content: payload.content,
    date,
    visibility: payload.visibility,
  });
}
