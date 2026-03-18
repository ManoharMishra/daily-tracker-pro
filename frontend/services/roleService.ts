import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type Permission = {
  id: string;
  name: string;
};

export type Role = {
  id: string;
  name: string;
  slug?: string;
  permissions: Permission[];
};

export async function listPermissions(): Promise<Permission[]> {
  const res = await apiClient.get<Envelope<Permission[]>>("/admin/permissions");
  return res.data?.data ?? res.data ?? [];
}

export async function listRoles(): Promise<Role[]> {
  const res = await apiClient.get<Envelope<Role[]>>("/admin/roles");
  const data = res.data?.data ?? res.data ?? [];
  return data.map((r: any) => ({
    ...r,
    permissions: r.permissions ?? r.mappings?.map((m: any) => m.permission) ?? [],
  }));
}

export async function createRole(payload: { name: string; slug?: string; permissionIds: string[] }) {
  const res = await apiClient.post<Envelope<Role>>("/admin/roles", payload);
  const data = res.data?.data ?? res.data;
  return data as Role;
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]) {
  const res = await apiClient.patch<Envelope<Role>>(`/admin/roles/${roleId}/permissions`, {
    permissionIds,
  });
  const data = res.data?.data ?? res.data;
  return data as Role;
}

