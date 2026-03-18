"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminGuard } from "@components/admin/AdminGuard";
import Link from "next/link";
import { getAllUsers, updateUser, type UserRow } from "@services/userService";
import { apiClient } from "@services/apiClient";
import { listDepartments } from "@services/systemService";
import { useUIStore } from "@store/uiStore";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";

type Envelope<T> = { success: boolean; data: T };

async function resetPassword(userId: string, newPassword: string): Promise<void> {
  await apiClient.patch<Envelope<{ ok: true }>>(`/admin/users/${userId}/reset-password`, {
    newPassword,
  });
}

function userLabel(u: UserRow) {
  return u.name?.trim() ? `${u.name} (${u.email})` : u.email;
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => getAllUsers(),
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["admin", "departments"],
    queryFn: () => listDepartments(),
  });

  const managers = useMemo(
    () => users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN"),
    [users]
  );

  const saveUser = useMutation({
    mutationFn: async (payload: {
      id: string;
      role?: string;
      managerId?: string | null;
      departmentId?: string | null;
    }) =>
      updateUser(payload.id, {
        role: payload.role,
        managerId: payload.managerId,
        departmentId: payload.departmentId,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  const [resetOpenFor, setResetOpenFor] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const doReset = useMutation({
    mutationFn: async () => {
      if (!resetOpenFor) return;
      await resetPassword(resetOpenFor.id, newPassword);
    },
    onSuccess: async () => {
      setNewPassword("");
      setResetOpenFor(null);
      addToast("Password reset successfully", "success");
    },
    onError: (e: any) => {
      addToast(e?.message ?? "Failed to reset password", "error");
    },
  });

  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">Users</h1>
          <p className="mt-1 text-sm text-muted">Manage roles, managers, and passwords.</p>
        </div>

        <Card className="p-6">
          <CardHeader
            title="User management"
            subtitle="Assign roles, reporting manager, and department."
            right={
              <div className="flex items-center gap-2">
                <Link href="/admin/users/create">
                  <Button variant="primary" size="sm">Create user</Button>
                </Link>
                {isLoading ? <Badge>Loading…</Badge> : null}
              </div>
            }
          />

          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Manager</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id} className="text-text">
                    <td className="px-3 py-2">{u.name ?? "—"}</td>
                    <td className="px-3 py-2">{u.email}</td>
                    <td className="px-3 py-2">
                      <select
                        className="rounded-md border border-border bg-card px-2 py-1 text-xs text-text"
                        value={u.role ?? "EMPLOYEE"}
                        onChange={(e) => saveUser.mutate({ id: u.id, role: e.target.value })}
                        disabled={saveUser.isPending}
                      >
                        <option value="EMPLOYEE">EMPLOYEE</option>
                        <option value="MANAGER">MANAGER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className="w-72 rounded-md border border-border bg-card px-2 py-1 text-xs text-text"
                        value={u.managerId ?? ""}
                        onChange={(e) =>
                          saveUser.mutate({
                            id: u.id,
                            managerId: e.target.value ? e.target.value : null,
                          })
                        }
                        disabled={saveUser.isPending}
                      >
                        <option value="">(none)</option>
                        {managers
                          .filter((m) => m.id !== u.id)
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {userLabel(m)}
                            </option>
                          ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className="w-56 rounded-md border border-border bg-card px-2 py-1 text-xs text-text"
                        value={u.departmentId ?? ""}
                        onChange={(e) =>
                          saveUser.mutate({
                            id: u.id,
                            departmentId: e.target.value ? e.target.value : null,
                          })
                        }
                        disabled={saveUser.isPending}
                      >
                        <option value="">(none)</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <Button variant="danger" size="sm" onClick={() => setResetOpenFor(u)}>
                        Reset Password
                      </Button>
                    </td>
                  </tr>
                ))}
                {!isLoading && users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-3 text-sm text-muted">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {resetOpenFor && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-text">Reset password</h3>
                  <p className="mt-1 text-sm text-muted">{userLabel(resetOpenFor)}</p>
                </div>
                <button
                  type="button"
                  className="text-muted hover:text-text transition-colors"
                  onClick={() => {
                    setResetOpenFor(null);
                    setNewPassword("");
                  }}
                >
                  ✕
                </button>
              </div>

              <div className="mt-4 space-y-2">
                <label className="text-sm font-medium text-text">New password</label>
                <input
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  type="password"
                  className="w-full rounded-md border border-border bg-background/40 px-3 py-2 text-sm text-text placeholder:text-muted outline-none focus:border-primary"
                  placeholder="Enter a new password…"
                />
                {newPassword.trim().length > 0 && newPassword.trim().length < 6 && (
                  <p className="text-xs text-warning">Password must be at least 6 characters.</p>
                )}
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setResetOpenFor(null);
                    setNewPassword("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => doReset.mutate()}
                  disabled={newPassword.trim().length < 6 || doReset.isPending}
                >
                  {doReset.isPending ? "Resetting…" : "Confirm reset"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}

