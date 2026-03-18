"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listNotifications,
  markNotificationRead,
  type Notification,
} from "@services/notificationService";
import { NotificationItem } from "./NotificationItem";

export function NotificationList() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => listNotifications({ page: 1, pageSize: 50 }),
  });

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications: Notification[] = data?.items ?? [];
  const total = data?.total ?? 0;

  if (error) {
    return (
      <div className="rounded-xl border border-red-800/50 bg-red-900/20 px-4 py-4 text-sm text-red-200">
        Failed to load notifications. Try again.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-6">
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-700/50" />
          ))}
        </div>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-8 text-center text-slate-500">
        No notifications yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {notifications.map((n) => (
          <NotificationItem
            key={n.id}
            notification={n}
            onMarkRead={(id) => markRead.mutate(id)}
          />
        ))}
      </ul>
      {total > 0 && (
        <p className="text-center text-sm text-slate-500">
          {total} notification{total !== 1 ? "s" : ""} total
        </p>
      )}
    </div>
  );
}
