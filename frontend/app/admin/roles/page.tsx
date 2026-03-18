"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminGuard } from "@components/admin/AdminGuard";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";
import { listPermissions, listRoles, createRole, updateRolePermissions } from "@services/roleService";
import { useUIStore } from "@store/uiStore";

export default function AdminRolesPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const { data: permissions = [], isLoading: loadingPerms } = useQuery({
    queryKey: ["admin", "permissions"],
    queryFn: () => listPermissions(),
  });
  const { data: roles = [], isLoading: loadingRoles } = useQuery({
    queryKey: ["admin", "roles"],
    queryFn: () => listRoles(),
  });

  const [newRoleName, setNewRoleName] = useState("");

  const createRoleMut = useMutation({
    mutationFn: async () =>
      createRole({
        name: newRoleName.trim(),
        slug: newRoleName.trim().toLowerCase().replace(/\s+/g, "-"),
        permissionIds: [],
      }),
    onSuccess: async () => {
      setNewRoleName("");
      await qc.invalidateQueries({ queryKey: ["admin", "roles"] });
      addToast("Role created", "success");
    },
    onError: (e: any) => addToast(e?.message ?? "Failed to create role", "error"),
  });

  const updateRolePermsMut = useMutation({
    mutationFn: async (payload: { roleId: string; permissionIds: string[] }) =>
      updateRolePermissions(payload.roleId, payload.permissionIds),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "roles"] });
      addToast("Role permissions updated", "success");
    },
    onError: (e: any) => addToast(e?.message ?? "Failed to update permissions", "error"),
  });

  const permsById = useMemo(
    () => new Map(permissions.map((p) => [p.id, p])),
    [permissions]
  );

  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">Roles</h1>
          <p className="mt-1 text-sm text-muted">
            Manage roles and the permissions they grant.
          </p>
        </div>

        <Card className="p-6">
          <CardHeader
            title="Role management"
            subtitle="Create roles and toggle permissions."
            right={
              (loadingPerms || loadingRoles) ? (
                <Badge>Loading…</Badge>
              ) : null
            }
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <input
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              placeholder="New role name (e.g. Team Lead)"
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted md:w-72"
            />
            <Button
              variant="primary"
              onClick={() => createRoleMut.mutate()}
              disabled={!newRoleName.trim() || createRoleMut.isPending}
            >
              Create role
            </Button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Slug</th>
                  <th className="px-3 py-2">Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {roles.map((role) => {
                  const currentIds = new Set(role.permissions.map((p) => p.id));
                  return (
                    <tr key={role.id} className="align-top text-text">
                      <td className="px-3 py-2">
                        <div className="font-medium">{role.name}</div>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted">
                        {role.slug ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-2">
                          {permissions.map((p) => {
                            const checked = currentIds.has(p.id);
                            return (
                              <label
                                key={p.id}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-background/40 px-2 py-1 text-[0.7rem] text-text"
                              >
                                <input
                                  type="checkbox"
                                  className="h-3 w-3 rounded border-border text-primary"
                                  checked={checked}
                                  onChange={() => {
                                    const next = new Set(currentIds);
                                    if (next.has(p.id)) next.delete(p.id);
                                    else next.add(p.id);
                                    updateRolePermsMut.mutate({
                                      roleId: role.id,
                                      permissionIds: Array.from(next),
                                    });
                                  }}
                                  disabled={updateRolePermsMut.isPending}
                                />
                                <span>{p.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {roles.length === 0 && !loadingRoles && (
              <p className="mt-4 text-sm text-muted">No roles defined yet.</p>
            )}
          </div>
        </Card>
      </div>
    </AdminGuard>
  );
}

