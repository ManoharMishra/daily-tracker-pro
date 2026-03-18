"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMySubmissions } from "@services/trackerService";
import { TrackerForm } from "@components/tracker/TrackerForm";
import { TrackerHistory } from "@components/tracker/TrackerHistory";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@store/useAuthStore";
import { useTranslation } from "react-i18next";

export default function TrackerPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation();

  useEffect(() => {
    if (user?.role === "ADMIN") {
      router.replace("/admin");
    }
  }, [router, user?.role]);

  if (user?.role === "ADMIN") return null;

  const { data: trackers, isLoading, isError, error } = useQuery({
    queryKey: ["tracker", "submissions"],
    queryFn: () => getMySubmissions({ limit: 20 }),
  });

  const handleSubmitSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["tracker", "submissions"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "alerts", "my"] });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text">{t("tracker.pageTitle")}</h1>
        <p className="mt-1 text-sm text-muted">
          {t("tracker.pageSubtitle")}
        </p>
      </div>

      {isError && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error?.message ?? t("tracker.loadError")}
        </div>
      )}

      <TrackerForm onSubmitSuccess={handleSubmitSuccess} />

      <TrackerHistory
        trackers={trackers ?? []}
        isLoading={isLoading}
        maxItems={20}
      />
    </div>
  );
}
