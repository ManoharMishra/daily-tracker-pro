"use client";

import { apiClient } from "./apiClient";
import type { Task } from "./taskService";

type Envelope<T> = { success: boolean; data: T };

export async function updateTaskStatus(id: string, status: string): Promise<Task> {
  const res = await apiClient.patch<Envelope<Task>>(`/tasks/${id}/status`, { status });
  return res.data.data;
}

