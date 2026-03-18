import { apiClient } from "./apiClient";

type Envelope<T> = { success: boolean; data: T };

export type ChatRequest = {
  message: string;
  contextType?: "self" | "team";
};

export type ChatResponse = {
  reply: string;
};

export async function sendChat(
  payload: ChatRequest
): Promise<ChatResponse> {
  try {
    const res = await apiClient.post<Envelope<ChatResponse>>("/chat", payload);
    const data = res.data?.data ?? res.data;
    if (!data?.reply) throw new Error("Invalid chat response");
    return data;
  } catch (e) {
    throw e;
  }
}

