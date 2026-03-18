"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChatWindow, type ChatMessage } from "@components/chat/ChatWindow";
import { useAuthStore } from "@store/useAuthStore";

export default function ChatPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      router.replace("/admin");
    }
  }, [router, user?.role]);

  if (user?.role === "ADMIN") return null;

  const handleMessageSent = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const handleAssistantReply = (content: string) => {
    setMessages((prev) => [...prev, { role: "assistant", content }]);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text">{t("employee.chat.pageTitle")}</h1>
        <p className="mt-1 text-sm text-muted">{t("employee.chat.pageSubtitle")}</p>
      </div>
      <ChatWindow
        messages={messages}
        onMessageSent={handleMessageSent}
        onAssistantReply={handleAssistantReply}
      />
    </div>
  );
}
