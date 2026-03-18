import { create } from "zustand";

export type User = {
  id: string;
  email: string;
  role: string;
  name?: string | null;
};

type AuthState = {
  user: User | null;
  token: string | null;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  clearAuth: () => void;
};

const getInitialState = (): Pick<AuthState, "user" | "token"> => {
  if (typeof window === "undefined") {
    return { user: null, token: null };
  }

  try {
    const token = window.localStorage.getItem("accessToken");
    const rawUser = window.localStorage.getItem("user");

    if (!token || !rawUser) {
      return { user: null, token: null };
    }

    const user = JSON.parse(rawUser) as User | null;
    if (!user) {
      return { user: null, token: null };
    }

    return { user, token };
  } catch {
    window.localStorage.removeItem("accessToken");
    window.localStorage.removeItem("user");
    return { user: null, token: null };
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  ...getInitialState(),
  setUser: (user) => {
    if (typeof window !== "undefined") {
      if (user) {
        window.localStorage.setItem("user", JSON.stringify(user));
      } else {
        window.localStorage.removeItem("user");
      }
    }
    set((state) => ({ ...state, user }));
  },
  setToken: (token) => {
    if (typeof window !== "undefined") {
      if (token) {
        window.localStorage.setItem("accessToken", token);
      } else {
        window.localStorage.removeItem("accessToken");
      }
    }
    set((state) => ({ ...state, token }));
  },
  clearAuth: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("accessToken");
      window.localStorage.removeItem("user");
    }
    set({ user: null, token: null });
  },
}));

