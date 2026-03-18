"use client";

import { NotificationList } from "@components/notifications/NotificationList";

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Notifications</h1>
        <p className="mt-1 text-slate-400">
          View and manage your notifications.
        </p>
      </div>
      <NotificationList />
    </div>
  );
}
