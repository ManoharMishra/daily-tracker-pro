"use client";

type StartOptions = {
  onResult: (text: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  lang?: string;
};

export const useSpeechRecognition = () => {
  const isBrowser = typeof window !== "undefined";

  const getConstructor = () => {
    if (!isBrowser) return null;
    const w = window as any;
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  };

  const startListening = ({ onResult, onStart, onEnd, lang }: StartOptions) => {
    const SpeechRecognition = getConstructor();
    if (!SpeechRecognition) {
      if (isBrowser) {
        alert("Voice input not supported in this browser");
      }
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang ?? "hi-IN";
    recognition.continuous = false;

    recognition.onstart = () => {
      onStart?.();
    };

    recognition.onresult = (event: any) => {
      try {
        const transcript = event.results[0][0].transcript;
        onResult(transcript);
      } finally {
        onEnd?.();
      }
    };

    recognition.onerror = () => {
      onEnd?.();
    };

    recognition.onend = () => {
      onEnd?.();
    };

    recognition.start();
  };

  return { startListening };
};

