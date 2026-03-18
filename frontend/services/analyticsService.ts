import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type TeamAnalytics = {
  submissionCount: number;
  productivityScore: number | null;
  blockersCount: number;
  approvalRate: number | null;
};

export type MyAnalytics = {
  submissionCount: number;
  productivityScore: number | null;
  blockersCount: number;
};

export async function getMyAnalytics(params?: {
  from?: string;
  to?: string;
}): Promise<MyAnalytics> {
  try {
    const res = await apiClient.get<Envelope<MyAnalytics>>("/analytics/me", { params });
    return res.data.data ?? { submissionCount: 0, productivityScore: null, blockersCount: 0 };
  } catch (e) {
    throw e;
  }
}

export async function getTeamAnalytics(params?: {
  from?: string;
  to?: string;
}): Promise<TeamAnalytics | null> {
  try {
    const res = await apiClient.get<Envelope<TeamAnalytics>>("/analytics/team", { params });
    return res.data?.data ?? null;
  } catch (e) {
    throw e;
  }
}

