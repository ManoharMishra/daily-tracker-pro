import { create } from "zustand";

export type Toast = {
  id: string;
  message: string;
  type: "success" | "error" | "info";
  createdAt: number;
};

type UIState = {
  toasts: Toast[];
  addToast: (message: string, type?: Toast["type"]) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
};

let toastId = 0;
function nextId() {
  return String(++toastId);
}

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  addToast: (message, type = "info") => {
    const id = nextId();
    const toast: Toast = { id, message, type, createdAt: Date.now() };
    set((s) => ({ toasts: [...s.toasts, toast].slice(-10) }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
}));
