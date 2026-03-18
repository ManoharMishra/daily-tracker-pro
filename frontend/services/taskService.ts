import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type TaskStatus = "OPEN" | "IN_PROGRESS" | "DONE" | "CLOSED" | string;

export type Task = {
  id: string;
  title: string;
  description: string | null;
  assignedToUserId: string;
  createdByUserId: string;
  trackerId?: string | null;
  tracker?: { id: string; authorId: string; date: string; status: string } | null;
  dueDate: string | null;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  assignedToUser?: { id: string; email: string; name?: string | null };
  createdByUser?: { id: string; email: string; name?: string | null };
};

export async function getMyTasks(): Promise<Task[]> {
  try {
    const res = await apiClient.get<Envelope<Task[]>>("/tasks/my");
    return res.data?.data ?? [];
  } catch (e) {
    throw e;
  }
}

export async function getTeamTasks(): Promise<Task[]> {
  try {
    const res = await apiClient.get<Envelope<Task[]>>("/tasks/team");
    return res.data?.data ?? [];
  } catch (e) {
    throw e;
  }
}

export type CreateTaskPayload = {
  title: string;
  description?: string;
  assignedToUserId: string;
  trackerId?: string;
  dueDate?: string;
};

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  try {
    const res = await apiClient.post<Envelope<Task>>("/tasks/create", payload);
    return res.data.data;
  } catch (e) {
    throw e;
  }
}

export type CreateTaskFromCommentPayload = {
  trackerId: string;
  comment: string;
  assignedTo: string;
  dueDate?: string;
};

export async function createTaskFromComment(
  payload: CreateTaskFromCommentPayload
): Promise<Task> {
  try {
    const res = await apiClient.post<Envelope<Task>>("/tasks/from-comment", payload);
    return res.data.data;
  } catch (e) {
    throw e;
  }
}

export async function getTaskById(id: string): Promise<Task | null> {
  try {
    const res = await apiClient.get<Envelope<Task | null>>(`/tasks/${id}`);
    return res.data?.data ?? null;
  } catch (e) {
    throw e;
  }
}

