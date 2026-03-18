"use client";

import { useRef, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendChat, type ChatResponse } from "@services/chatService";
import { useUIStore } from "@store/uiStore";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { Card } from "@components/ui/Card";
import { useTranslation } from "react-i18next";

export type ChatMessage = { role: "user" | "assistant"; content: string };

type ChatWindowProps = {
  messages: ChatMessage[];
  onMessageSent: (msg: ChatMessage) => void;
  onAssistantReply: (content: string) => void;
};

export function ChatWindow({
  messages,
  onMessageSent,
  onAssistantReply,
}: ChatWindowProps) {
  const { t } = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const send = useMutation({
    mutationFn: sendChat,
    onSuccess: (data: ChatResponse) => {
      onAssistantReply(data.reply);
      queryClient.invalidateQueries({ queryKey: ["chat"] });
    },
    onError: (err: Error) => addToast(err.message, "error"),
  });

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [messages]);

  const handleSend = (text: string) => {
    onMessageSent({ role: "user", content: text });
    send.mutate({ message: text, contextType: "self" });
  };

  return (
    <Card className="flex h-[calc(100vh-12rem)] flex-col p-0">
      <div ref={listRef} className="flex-1 overflow-y-auto space-y-3 p-4">
        {messages.length === 0 && (
          <p className="py-8 text-center text-muted">
            {t("employee.chat.emptyHint")}
          </p>
        )}
        {messages.map((m, i) => (
          <MessageBubble key={i} role={m.role} content={m.content} />
        ))}
        {send.isPending && (
          <div className="flex justify-start">
            <div className="rounded-lg bg-background/60 px-3 py-2 text-sm text-muted">
              {t("employee.chat.thinking")}
            </div>
          </div>
        )}
      </div>
      <ChatInput
        onSend={handleSend}
        disabled={send.isPending}
        placeholder={t("employee.chat.typeMessage")}
      />
    </Card>
  );
}
