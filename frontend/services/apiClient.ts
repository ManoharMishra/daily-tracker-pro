import axios, { AxiosError } from "axios";

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000",
  withCredentials: false,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("accessToken");
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Debug logging
    // eslint-disable-next-line no-console
    console.log("[apiClient] Authorization header set:", !!token);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (typeof window !== "undefined" && error.response?.status === 401) {
      window.localStorage.clear();
      window.location.href = "/login";
    }

    const apiError = error.response?.data as
      | { success?: boolean; message?: string; error?: string }
      | undefined;
    const message =
      apiError?.message || apiError?.error || error.message || "Unknown error";
    return Promise.reject(new Error(message));
  }
);

