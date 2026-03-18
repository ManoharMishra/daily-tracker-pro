"use client";

import { useState, useRef, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendChat, type ChatResponse } from "@services/chatService";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";

type Message = { role: "user" | "assistant"; content: string };

export function ChatPanel() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const send = useMutation({
    mutationFn: sendChat,
    onSuccess: (data: ChatResponse) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
      queryClient.invalidateQueries({ queryKey: ["chat"] });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || send.isPending) return;
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    send.mutate({ message: text, contextType: "self" });
  };

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [messages]);

  return (
    <Card className="flex h-[calc(100vh-12rem)] flex-col p-0">
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto p-4"
      >
        {messages.length === 0 && (
          <p className="py-8 text-center text-muted">
            Ask about your work history, productivity, or blockers.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-text border border-border"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {send.isPending && (
          <div className="flex justify-start">
            <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted">
              Thinking…
            </div>
          </div>
        )}
      </div>
      <form onSubmit={onSubmit} className="border-t border-border p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message…"
            className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-text placeholder:text-muted outline-none focus:border-primary"
            disabled={send.isPending}
          />
          <Button type="submit" variant="primary" disabled={!input.trim() || send.isPending}>
            Send
          </Button>
        </div>
      </form>
    </Card>
  );
}
