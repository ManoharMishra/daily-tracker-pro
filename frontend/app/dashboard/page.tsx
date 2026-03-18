"use client";

import { useTranslation } from "react-i18next";
import { useAuthStore } from "@store/useAuthStore";
import { EmployeeDashboard } from "@components/dashboard/EmployeeDashboard";
import { ManagerDashboard } from "@components/dashboard/ManagerDashboard";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  if (!user) {
    return (
      <div className="bg-[var(--bg)] text-[var(--text)] min-h-screen p-6">
        <div className="rounded-xl border border-gray-200 bg-[var(--card)] p-6 shadow-sm dark:border-gray-700">
          {t("common.loading")}
        </div>
      </div>
    );
  }

  if (user.role === "MANAGER" || user.role === "ADMIN") {
    return (
      <div className="bg-[var(--bg)] text-[var(--text)] min-h-screen">
        <ManagerDashboard />
      </div>
    );
  }

  return (
    <div className="bg-[var(--bg)] text-[var(--text)] min-h-screen">
      <EmployeeDashboard />
    </div>
  );
}
