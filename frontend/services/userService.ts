import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type TeamMember = {
  id: string;
  email: string;
  name?: string | null;
  role?: string | null;
  managerId?: string | null;
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
};

export async function getTeamMembers(): Promise<TeamMember[]> {
  try {
    const res = await apiClient.get<Envelope<TeamMember[]>>("/users/team");
    return res.data?.data ?? [];
  } catch (e) {
    throw e;
  }
}

export type UserRow = {
  id: string;
  email: string;
  name?: string | null;
  role?: string | null;
  managerId?: string | null;
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
};

export async function getAllUsers(): Promise<UserRow[]> {
  try {
    const res = await apiClient.get<Envelope<UserRow[]>>("/users");
    return res.data?.data ?? [];
  } catch (e) {
    throw e;
  }
}

export async function updateUser(
  id: string,
  payload: {
    name?: string | null;
    role?: string;
    managerId?: string | null;
    departmentId?: string | null;
  }
): Promise<UserRow> {
  try {
    const res = await apiClient.patch<Envelope<UserRow>>(`/users/${id}`, payload);
    return res.data.data!;
  } catch (e) {
    throw e;
  }
}

