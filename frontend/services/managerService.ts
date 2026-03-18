import { apiClient } from "./apiClient";
import type { Tracker, TrackerComment } from "./trackerService";

type Envelope<T> = { success: boolean; data: T };

export type ManagerReview = {
  id: string;
  submissionId: string;
  managerId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SubmissionWithReviews = {
  submission: Tracker & {
    user?: {
      id: string;
      email: string;
      name?: string | null;
    };
    aiReport?: { summary?: string; productivity?: string; blockers?: string[] };
  };
  reviews: ManagerReview[];
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function listSubmissions(params?: {
  page?: number;
  pageSize?: number;
  from?: string;
  to?: string;
}): Promise<Paginated<Tracker>> {
  try {
    const res = await apiClient.get<Envelope<Paginated<Tracker>>>("/manager/submissions", {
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

export async function getSubmission(
  id: string
): Promise<SubmissionWithReviews> {
  try {
    const res = await apiClient.get<Envelope<SubmissionWithReviews>>(
      `/manager/submissions/${id}`
    );
    const data = res.data?.data ?? res.data;
    if (!data) throw new Error("Tracker not found");
    return data;
  } catch (e) {
    throw e;
  }
}

export async function approveSubmission(
  id: string,
  comment?: string
): Promise<ManagerReview> {
  try {
    const res = await apiClient.post<Envelope<ManagerReview>>(
      `/manager/submissions/${id}/approve`,
      { comment }
    );
    const data = res.data?.data ?? res.data;
    if (!data) throw new Error("Failed to approve");
    return data;
  } catch (e) {
    throw e;
  }
}

export async function rejectSubmission(
  id: string,
  comment: string
): Promise<ManagerReview> {
  try {
    const res = await apiClient.post<Envelope<ManagerReview>>(
      `/manager/submissions/${id}/reject`,
      { comment }
    );
    const data = res.data?.data ?? res.data;
    if (!data) throw new Error("Failed to reject");
    return data;
  } catch (e) {
    throw e;
  }
}

export type HierarchyTreeNode = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  managerId: string | null;
  department?: { id: string; name: string } | null;
  latestTracker?: { id: string; date: string; status: string } | null;
  productivityScore?: number | null;
  pendingTasksCount?: number | null;
  children: HierarchyTreeNode[];
};

export async function getHierarchy(): Promise<{ tree: HierarchyTreeNode[] }> {
  try {
    const res = await apiClient.get<Envelope<{ tree: HierarchyTreeNode[] }>>(
      "/manager/hierarchy"
    );
    const data = res.data?.data ?? res.data;
    if (!data) return { tree: [] };
    return data;
  } catch (e) {
    throw e;
  }
}

/** Add comment to a tracker (POST /tracker/comment). */
export async function commentOnSubmission(
  trackerId: string,
  comment: string
): Promise<TrackerComment> {
  try {
    const res = await apiClient.post<Envelope<TrackerComment>>("/tracker/comment", {
      trackerId,
      comment,
    });
    const data = res.data?.data ?? res.data;
    if (!data) throw new Error("Failed to add comment");
    return data;
  } catch (e) {
    throw e;
  }
}

