import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type NotificationType =
  | "SUBMISSION_CREATED"
  | "AI_ANALYSIS_COMPLETED"
  | "REVIEW_UPDATED";

export type Notification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
  emailSent: boolean;
  metadata?: unknown;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function listNotifications(params?: {
  page?: number;
  pageSize?: number;
}): Promise<Paginated<Notification>> {
  try {
    const res = await apiClient.get<Envelope<Paginated<Notification>>>("/notifications", {
      params,
    });
    const data = res.data.data;
    if (!data) {
      return { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
    }
    return data;
  } catch (e) {
    throw e;
  }
}

export async function markNotificationRead(
  id: string
): Promise<{ updated: number }> {
  try {
    const res = await apiClient.post<Envelope<{ updated: number }>>(
      `/notifications/${id}/read`
    );
    return res.data.data;
  } catch (e) {
    throw e;
  }
}

