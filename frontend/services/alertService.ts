"use client";

import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type Alert = {
  id: string;
  userId: string;
  message: string;
  type: string;
  createdAt: string;
  resolved: boolean;
};

export async function getMyAlerts(): Promise<Alert[]> {
  const res = await apiClient.get<Envelope<Alert[]>>("/alerts/my");
  return res.data?.data ?? [];
}

export async function getTeamAlerts(): Promise<{ byUser: Record<string, Alert[]>; alerts: Alert[] }> {
  const res = await apiClient.get<Envelope<{ byUser: Record<string, Alert[]>; alerts: Alert[] }>>(
    "/alerts/team"
  );
  return res.data?.data ?? { byUser: {}, alerts: [] };
}

