"use client";

import type { Notification } from "@services/notificationService";

type NotificationItemProps = {
  notification: Notification;
  onMarkRead?: (id: string) => void;
};

export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const isRead = !!notification.readAt;

  return (
    <li
      className={`rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 ${
        isRead ? "opacity-75" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-100">{notification.title}</p>
          <p className="mt-1 text-sm text-slate-400">{notification.body}</p>
          <p className="mt-2 text-xs text-slate-500">
            {new Date(notification.createdAt).toLocaleString()}
          </p>
        </div>
        {!isRead && onMarkRead && (
          <button
            type="button"
            onClick={() => onMarkRead(notification.id)}
            className="shrink-0 rounded-md border border-slate-600 bg-slate-700/50 px-2 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Mark read
          </button>
        )}
      </div>
    </li>
  );
}
