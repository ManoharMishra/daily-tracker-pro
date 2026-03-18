"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { useAuthStore } from "@store/useAuthStore";
import { ThemeToggle } from "@components/ui/ThemeToggle";
import { LanguageToggle } from "@components/ui/LanguageToggle";
import { useTranslation } from "react-i18next";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const { t } = useTranslation();

  const brand = (
    <div className="px-4 py-4">
      <div className="text-sm font-semibold text-text">{t("app.name")}</div>
      <div className="mt-0.5 text-xs text-muted">{t("app.tagline")}</div>
    </div>
  );

  const menuItems: { label: string; path: string }[] =
    user?.role === "ADMIN"
      ? [
          { label: t("nav.adminDashboard"), path: "/admin" },
          { label: t("nav.adminUsers"), path: "/admin/users" },
          { label: t("nav.adminDepartments"), path: "/admin/departments" },
          { label: t("nav.adminRoles"), path: "/admin/roles" },
          { label: t("nav.adminAiConfig"), path: "/admin/ai-config" },
        ]
      : [
          { label: t("nav.controlCenter"), path: "/dashboard" },
          ...(user?.role === "MANAGER" ? [{ label: t("nav.teamTracker"), path: "/manager" }] : []),
          { label: t("nav.dailyTracker"), path: "/tracker" },
          { label: t("nav.chatAssistant"), path: "/chat" },
          { label: t("nav.analytics"), path: "/analytics" },
        ];

  const iconFor = (path: string) => {
    if (path.startsWith("/admin")) return "⚙️";
    if (path === "/dashboard") return "🏠";
    if (path === "/tracker") return "📝";
    if (path === "/chat") return "💬";
    if (path === "/analytics") return "📈";
    if (path === "/manager") return "👥";
    return "•";
  };

  const onLogout = () => {
    clearAuth();
    router.replace("/login");
  };

  return (
    <aside className="hidden h-screen w-64 flex-col border-r border-border bg-sidebar md:flex">
      {brand}
      <nav className="flex-1 space-y-1 px-2 pb-4">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={clsx(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname?.startsWith(item.path)
                ? "bg-primary/10 text-text"
                : "text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
            )}
          >
            <span className="text-base">{iconFor(item.path)}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      {user && (
        <div className="border-t border-border px-3 py-3">
          <div className="rounded-xl border border-border bg-card px-3 py-3 text-xs text-muted shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
              </div>
              <button
                onClick={onLogout}
                className="rounded-md border border-border bg-background px-2.5 py-1 text-[0.7rem] font-medium text-text transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Logout
              </button>
            </div>
            <div className="mt-2">
              <div className="truncate text-sm font-medium text-text">
                {user.name ?? user.email}
              </div>
              <div className="mt-0.5 text-[0.7rem] uppercase">
                {user.role ?? "EMPLOYEE"}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

