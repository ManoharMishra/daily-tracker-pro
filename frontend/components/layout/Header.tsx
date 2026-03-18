"use client";

import { useAuthStore } from "@store/useAuthStore";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemeToggle } from "@components/ui/ThemeToggle";
import { LanguageToggle } from "@components/ui/LanguageToggle";

const TITLES: Record<string, string> = {
  "/dashboard": "Control Center",
  "/tracker": "Daily Tracker",
  "/chat": "Chat Assistant",
  "/manager": "Team Tracker",
  "/analytics": "Analytics",
  "/notifications": "Notifications",
  "/admin": "System Control Panel",
  "/admin/users": "Users",
  "/admin/departments": "Departments",
  "/admin/ai-config": "AI Config",
};

export function Header() {
  const { user, clearAuth } = useAuthStore();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const title =
    Object.entries(TITLES).find(([path]) => pathname.startsWith(path))?.[1] ??
    t("app.name");

  const menuItems = useMemo(() => {
    if (user?.role === "ADMIN") {
      return [
        { label: "Dashboard", path: "/admin" },
        { label: "Users", path: "/admin/users" },
        { label: "Departments", path: "/admin/departments" },
        { label: "AI Config", path: "/admin/ai-config" },
      ];
    }

    return [
      { label: "Control Center", path: "/dashboard" },
      ...(user?.role === "MANAGER" ? [{ label: "Team Tracker", path: "/manager" }] : []),
      { label: "Daily Tracker", path: "/tracker" },
      { label: "Chat Assistant", path: "/chat" },
      { label: "Analytics", path: "/analytics" },
    ];
  }, [user?.role]);

  const onLogout = () => {
    clearAuth();
    router.replace("/login");
  };

  return (
    <header className="flex items-center justify-between border-b border-border bg-background/70 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-2">
        {user && (
          <div className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-md border border-border bg-card px-2 py-1 text-sm font-medium text-text shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              ☰
            </button>
            {menuOpen && (
              <div className="absolute left-0 top-10 z-50 w-56 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
                <nav className="p-2">
                  {menuItems.map((item) => (
                    <Link
                      key={item.path}
                      href={item.path}
                      className={`block rounded-md px-3 py-2 text-sm ${
                        pathname.startsWith(item.path)
                          ? "bg-primary/10 text-text"
                          : "text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>
        )}
        <h1 className="text-lg font-semibold text-text">{title}</h1>
      </div>
      <div className="flex items-center gap-3 text-sm text-muted">
        <LanguageToggle />
        <ThemeToggle />
        {user && (
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex flex-col text-right">
              <span className="font-medium text-text">{user.name ?? user.email}</span>
              <span className="text-xs uppercase text-muted">{user.role ?? "EMPLOYEE"}</span>
            </div>
            <button
              onClick={onLogout}
              className="rounded-md border border-border bg-card px-3 py-1 text-xs font-medium text-text shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

