"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { AdminGuard } from "@components/admin/AdminGuard";
import { apiClient } from "@services/apiClient";
import { getAllUsers, type UserRow } from "@services/userService";
import { listDepartments } from "@services/systemService";
import { useUIStore } from "@store/uiStore";
import { Card, CardHeader } from "@components/ui/Card";
import { Button } from "@components/ui/Button";

type Envelope<T> = { success: boolean; data: T; message?: string };

type Role = "EMPLOYEE" | "MANAGER" | "ADMIN";

export default function AdminCreateUserPage() {
  const router = useRouter();
  const addToast = useUIStore((s) => s.addToast);

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => getAllUsers(),
  });
  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["admin", "departments"],
    queryFn: () => listDepartments(),
  });

  const managers = useMemo(
    () => users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN"),
    [users]
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EMPLOYEE");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [managerId, setManagerId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const createUser = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        departmentId: departmentId || undefined,
        managerId: managerId || undefined,
      };
      const res = await apiClient.post<Envelope<UserRow>>("/admin/users", payload);
      return res.data.data;
    },
    onSuccess: async () => {
      addToast("User created successfully", "success");
      router.push("/admin/users");
      router.refresh();
    },
    onError: (e: any) => {
      setError(e?.message ?? "Failed to create user");
    },
  });

  const canSubmit =
    !!name.trim() &&
    !!email.trim() &&
    !!password.trim() &&
    (role !== "EMPLOYEE" || true);

  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">Create user</h1>
          <p className="mt-1 text-sm text-muted">Add a user with role, department, and manager.</p>
        </div>

        <Card className="p-6">
          <CardHeader title="User details" subtitle="Fill in the user profile fields." />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-text">Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text">Email *</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text">Password *</label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text placeholder:text-muted"
                placeholder="At least 6 characters"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text">Role *</label>
              <select
                value={role}
                onChange={(e) => {
                  const r = e.target.value as Role;
                  setRole(r);
                  if (r === "MANAGER") setManagerId("");
                }}
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
              >
                <option value="EMPLOYEE">EMPLOYEE</option>
                <option value="MANAGER">MANAGER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              {role === "EMPLOYEE" && (
                <p className="mt-1 text-xs text-muted">Manager is recommended for employees.</p>
              )}
              {role === "MANAGER" && (
                <p className="mt-1 text-xs text-muted">Managers can be top-level (no manager).</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-text">Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                disabled={loadingDepts}
              >
                <option value="">(none)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-text">Manager</label>
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text"
                disabled={loadingUsers || role === "MANAGER"}
              >
                <option value="">(none)</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name ?? m.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <div className="mt-4 flex gap-2">
            <Button type="button" onClick={() => router.push("/admin/users")}>Cancel</Button>
            <Button
              type="button"
              variant="primary"
              disabled={!canSubmit || createUser.isPending}
              onClick={() => {
                setError(null);
                if (!name.trim() || !email.trim() || !password.trim()) {
                  setError("Name, email, and password are required.");
                  return;
                }
                createUser.mutate();
              }}
            >
              {createUser.isPending ? "Creating…" : "Create user"}
            </Button>
          </div>
        </Card>
      </div>
    </AdminGuard>
  );
}

