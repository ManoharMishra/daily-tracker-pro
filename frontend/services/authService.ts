import { apiClient } from "./apiClient";

export type User = {
  id: string;
  email: string;
  role: string;
  name?: string | null;
};

export type AuthResponse = {
  accessToken: string;
  user: User;
};

export async function login(email: string, password: string): Promise<AuthResponse> {
  try {
    const res = await apiClient.post<{ success: boolean; data: AuthResponse }>("/auth/login", {
      email,
      password,
    });
    const data = res.data?.data ?? (res.data as any);
    if (!data?.accessToken || !data?.user) throw new Error("Invalid login response");
    return data;
  } catch (e) {
    throw e;
  }
}

export async function register(
  email: string,
  password: string,
  name?: string
): Promise<AuthResponse> {
  try {
    const res = await apiClient.post<{ success: boolean; data: AuthResponse }>("/auth/register", {
      email,
      password,
      name,
    });
    const data = res.data?.data ?? (res.data as any);
    if (!data?.accessToken || !data?.user) throw new Error("Invalid register response");
    return data;
  } catch (e) {
    throw e;
  }
}

