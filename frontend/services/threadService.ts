"use client";

import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type ThreadMessage = {
  user: { id: string; email: string; name?: string | null };
  content: string;
  createdAt: string;
};

export type ThreadResponse = { messages: ThreadMessage[] };

export async function getThread(type: "tracker" | "task", id: string): Promise<ThreadResponse> {
  const res = await apiClient.get<Envelope<ThreadResponse>>(`/thread/${type}/${id}`);
  return res.data.data;
}

export async function postThreadMessage(
  type: "tracker" | "task",
  id: string,
  content: string
): Promise<ThreadResponse> {
  const res = await apiClient.post<Envelope<ThreadResponse>>(`/thread/${type}/${id}`, { content });
  return res.data.data;
}

