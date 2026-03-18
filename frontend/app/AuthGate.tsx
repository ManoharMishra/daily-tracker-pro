"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@store/useAuthStore";

function routeForRole(role: string | undefined) {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "MANAGER":
      return "/manager";
    case "EMPLOYEE":
    default:
      return "/dashboard";
  }
}

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isLogin = pathname === "/login";
  const authed = !!user && !!token;
  const target = useMemo(() => routeForRole(user?.role), [user?.role]);

  useEffect(() => {
    if (!mounted) return;

    if (!authed && !isLogin) {
      router.push("/login");
      return;
    }

    if (authed && isLogin) {
      router.push(target);
    }
  }, [mounted, authed, isLogin, router, target]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background p-6 text-text">
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <div className="h-10 w-48 animate-pulse rounded bg-card" />
          <div className="h-28 w-full animate-pulse rounded bg-card" />
          <div className="h-28 w-full animate-pulse rounded bg-card" />
          <div className="h-28 w-full animate-pulse rounded bg-card" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

