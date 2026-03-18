"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { login } from "@services/authService";
import { useAuthStore } from "@store/useAuthStore";
import { Card } from "@components/ui/Card";
import { Button } from "@components/ui/Button";

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setUser = useAuthStore((s) => s.setUser);
  const setToken = useAuthStore((s) => s.setToken);
  const router = useRouter();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { accessToken, user } = await login(email, password);
      setUser(user);
      setToken(accessToken);
      const role = user?.role;
      if (role === "ADMIN") router.replace("/admin");
      else if (role === "MANAGER") router.replace("/manager");
      else router.replace("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("login.loginFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full items-center justify-center">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
        <Card className="p-6">
          <h1 className="text-xl font-semibold text-text">{t("login.title")}</h1>
          <div>
            <label className="block text-sm text-text">{t("login.email")}</label>
            <input
              type="email"
              className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text outline-none focus:border-primary"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-text">{t("login.password")}</label>
            <input
              type="password"
              className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-text outline-none focus:border-primary"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2 text-xs text-muted">
            <button
              type="button"
              className="rounded bg-card px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => {
                setEmail("admin@test.com");
                setPassword("password");
              }}
            >
              {t("login.demoAdmin")}
            </button>
            <button
              type="button"
              className="rounded bg-card px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => {
                setEmail("manager@test.com");
                setPassword("password");
              }}
            >
              {t("login.demoManager")}
            </button>
            <button
              type="button"
              className="rounded bg-card px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => {
                setEmail("employee@test.com");
                setPassword("password");
              }}
            >
              {t("login.demoEmployee")}
            </button>
          </div>
          <Button type="submit" disabled={loading} variant="primary" className="w-full">
            {loading ? t("login.signingIn") : t("login.signIn")}
          </Button>
        </Card>
      </form>
    </div>
  );
}
