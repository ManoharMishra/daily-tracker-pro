"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TeamTrackerList } from "@components/manager/TeamTrackerList";
import { TrackerReviewPanel } from "@components/manager/TrackerReviewPanel";
import { useAuthStore } from "@store/useAuthStore";
import { useTranslation } from "react-i18next";

export default function ManagerPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  useEffect(() => {
    if (!user || (user.role !== "MANAGER" && user.role !== "ADMIN")) {
      router.push("/dashboard");
      return;
    }
  }, [router, user]);

  if (!user || (user.role !== "MANAGER" && user.role !== "ADMIN")) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">{t("manager.page.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("manager.page.subtitle")}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-lg font-medium text-text">
            {t("manager.sections.teamTrackers")}
          </h2>
          <TeamTrackerList />
        </div>
        <div>
          <h2 className="mb-3 text-lg font-medium text-text">
            {t("manager.sections.review")}
          </h2>
          <Suspense
            fallback={
              <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
            }
          >
            <TrackerReviewPanel />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
