"use client";

import { useEffect, useState } from "react";
import i18n from "../../i18n";

type Lang = "en" | "hi";

export function LanguageToggle() {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const stored = typeof window !== "undefined" ? window.localStorage.getItem("lang") : null;
    const initial: Lang = stored === "hi" ? "hi" : "en";
    setLang(initial);
    i18n.changeLanguage(initial);
  }, []);

  const change = (next: Lang) => {
    setLang(next);
    i18n.changeLanguage(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lang", next);
    }
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-1 py-0.5 text-[0.7rem] text-muted">
      <button
        type="button"
        onClick={() => change("en")}
        className={`rounded-full px-2 py-0.5 ${
          lang === "en" ? "bg-primary/10 text-text" : ""
        }`}
      >
        EN
      </button>
      <span>|</span>
      <button
        type="button"
        onClick={() => change("hi")}
        className={`rounded-full px-2 py-0.5 ${
          lang === "hi" ? "bg-primary/10 text-text" : ""
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}

