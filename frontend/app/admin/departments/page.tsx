"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminGuard } from "@components/admin/AdminGuard";
import { getAllUsers, updateUser, type UserRow } from "@services/userService";
import { createDepartment, listDepartments } from "@services/systemService";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";
import { Badge } from "@components/ui/Badge";

export default function AdminDepartmentsPage() {
  const qc = useQueryClient();
  const [newDept, setNewDept] = useState("");

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["admin", "departments"],
    queryFn: () => listDepartments(),
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => getAllUsers(),
  });

  const createDept = useMutation({
    mutationFn: async () => createDepartment(newDept),
    onSuccess: async () => {
      setNewDept("");
      await qc.invalidateQueries({ queryKey: ["admin", "departments"] });
    },
  });

  const saveUser = useMutation({
    mutationFn: async (payload: { id: string; departmentId: string | null }) =>
      updateUser(payload.id, { departmentId: payload.departmentId }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  const byDept = useMemo(() => {
    const map = new Map<string, UserRow[]>();
    for (const u of users) {
      const key = u.department?.name ?? "Unassigned";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(u);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [users]);

  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">Departments</h1>
          <p className="mt-1 text-sm text-muted">Create departments and assign users.</p>
        </div>

        <Card className="p-6">
          <CardHeader
            title="Department management"
            subtitle="Group users by department for reporting."
            right={(loadingDepts || loadingUsers) ? <Badge>Loading…</Badge> : null}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <input
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="New department name"
              className="w-64 rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
            />
            <Button
              variant="primary"
              onClick={() => createDept.mutate()}
              disabled={!newDept.trim() || createDept.isPending}
            >
              Create
            </Button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {byDept.map(([deptName, deptUsers]) => (
              <div key={deptName} className="rounded-lg border border-border bg-background/40 p-3">
                <p className="text-sm font-medium text-text">{deptName}</p>
                <ul className="mt-2 space-y-2">
                  {deptUsers.map((u) => (
                    <li key={u.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-text">{u.name ?? u.email}</p>
                        <p className="text-xs text-muted">{u.email}</p>
                      </div>
                      <select
                        className="rounded-md border border-border bg-card px-2 py-1 text-xs text-text"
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
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminGuard>
  );
}

