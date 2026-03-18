"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@store/useAuthStore";

const PUBLIC_ROUTES = ["/login"];

export function useAuthGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (PUBLIC_ROUTES.includes(pathname ?? "")) return;
    if (!user) {
      router.replace("/login");
    }
  }, [user, pathname, router]);
}

