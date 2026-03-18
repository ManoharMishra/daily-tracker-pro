import { apiClient } from "./apiClient";

export type VoiceUploadResponse = {
  status: "queued" | string;
};

export async function uploadVoice(file: File, date?: string): Promise<VoiceUploadResponse> {
  try {
    const form = new FormData();
    form.append("file", file);
    if (date) form.append("date", date);

    const res = await apiClient.post<
      { success?: boolean; data?: VoiceUploadResponse } | VoiceUploadResponse
    >("/voice/upload", form, {
      headers: {
        // Let browser set multipart boundary
        "Content-Type": "multipart/form-data",
      },
    });

    const data = (res.data as any)?.data ?? res.data;
    return data ?? { status: "queued" };
  } catch (e) {
    throw e;
  }
}

