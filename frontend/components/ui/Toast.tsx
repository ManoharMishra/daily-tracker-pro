"use client";

import { useUIStore } from "@store/uiStore";

const typeStyles = {
  success: "bg-emerald-800/90 text-emerald-100 border-emerald-700",
  error: "bg-red-800/90 text-red-100 border-red-700",
  info: "bg-slate-700/90 text-slate-100 border-slate-600",
};

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2 shadow-lg ${typeStyles[t.type]}`}
          role="alert"
        >
          <span className="text-sm">{t.message}</span>
          <button
            type="button"
            onClick={() => removeToast(t.id)}
            className="shrink-0 rounded p-1 hover:bg-white/10"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
