"use client";

import Link from "next/link";
import { AdminGuard } from "@components/admin/AdminGuard";
import { Card } from "@components/ui/Card";

export default function AdminHomePage() {
  return (
    <AdminGuard>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-text">System Control Panel</h1>
          <p className="mt-1 text-sm text-muted">Users, structure, and AI behavior.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/users" className="group">
            <Card className="p-5 transition-colors group-hover:bg-slate-50 dark:group-hover:bg-slate-800">
              <p className="text-sm font-semibold text-text">Users</p>
              <p className="mt-1 text-sm text-muted">Roles, managers, password resets</p>
            </Card>
          </Link>
          <Link href="/admin/roles" className="group">
            <Card className="p-5 transition-colors group-hover:bg-slate-50 dark:group-hover:bg-slate-800">
              <p className="text-sm font-semibold text-text">Roles</p>
              <p className="mt-1 text-sm text-muted">Role definitions and permissions</p>
            </Card>
          </Link>
          <Link href="/admin/departments" className="group">
            <Card className="p-5 transition-colors group-hover:bg-slate-50 dark:group-hover:bg-slate-800">
              <p className="text-sm font-semibold text-text">Departments</p>
              <p className="mt-1 text-sm text-muted">Create and assign departments</p>
            </Card>
          </Link>
          <Link href="/admin/ai-config" className="group">
            <Card className="p-5 transition-colors group-hover:bg-slate-50 dark:group-hover:bg-slate-800">
              <p className="text-sm font-semibold text-text">AI Config</p>
              <p className="mt-1 text-sm text-muted">Questions, template, tone</p>
            </Card>
          </Link>
        </div>
      </div>
    </AdminGuard>
  );
}

