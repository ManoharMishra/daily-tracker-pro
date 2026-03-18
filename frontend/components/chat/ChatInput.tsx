"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@components/ui/Button";
import { useSpeechRecognition } from "@hooks/useSpeechRecognition";

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

export function ChatInput({
  onSend,
  disabled,
  placeholder,
}: ChatInputProps) {
  const { t } = useTranslation();
  const ph = placeholder ?? t("employee.chat.typeMessage");
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const { startListening } = useSpeechRecognition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || disabled) return;
    onSend(text);
    setInput("");
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-border p-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ph}
          className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-text placeholder:text-muted outline-none focus:border-primary"
          disabled={disabled}
        />
        <button
          type="button"
          disabled={disabled}
          className="rounded-full border border-border bg-card px-2 py-1 text-lg leading-none text-text hover:bg-background/80 disabled:opacity-60"
          onClick={() =>
            startListening({
              onResult: (text) =>
                setInput((prev) => (prev ? prev + " " + text : text)),
              onStart: () => setListening(true),
              onEnd: () => setListening(false),
            })
          }
          aria-label="Start voice input"
        >
          🎤
        </button>
        <Button type="submit" variant="primary" disabled={!input.trim() || disabled}>
          {t("common.send")}
        </Button>
      </div>
      {listening && (
        <p className="mt-1 text-xs text-muted">Listening...</p>
      )}
    </form>
  );
}
