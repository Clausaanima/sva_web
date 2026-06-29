"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { mapLoginError } from "@/lib/auth/login-errors";
import { assertApprovedAccess, fetchMeProfile, login } from "@/lib/api/auth-api";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  username: z.string().min(1, "Введите имя для входа"),
  password: z.string().min(1, "Введите пароль"),
});

const fieldClass =
  "w-full min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const redirectTo = (() => {
    const from = searchParams.get("from");
    if (from && from.startsWith("/") && !from.startsWith("/login")) {
      return from;
    }
    return "/catalog";
  })();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setFormError(null);

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Заполните поля");
      return;
    }

    setLoading(true);
    try {
      await login(parsed.data.username.trim(), parsed.data.password);
      const me = await fetchMeProfile();
      const isStaff = Boolean(me.is_staff);
      if (!isStaff) {
        await assertApprovedAccess();
      }
      const fromAdmin = searchParams.get("from")?.startsWith("/admin");
      const target = isStaff
        ? fromAdmin
          ? searchParams.get("from")!
          : redirectTo === "/catalog"
            ? "/admin"
            : redirectTo
        : redirectTo;
      router.replace(target);
      router.refresh();
    } catch (err) {
      setFormError(mapLoginError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      className="w-full max-w-sm space-y-4"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="space-y-1.5 text-left">
        <label htmlFor="username" className="text-sm text-muted-foreground">
          Имя для входа
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoFocus
          required
          disabled={loading}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={fieldClass}
          data-testid="login-username"
        />
      </div>
      <div className="space-y-1.5 text-left">
        <label htmlFor="password" className="text-sm text-muted-foreground">
          Пароль
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={loading}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
          data-testid="login-password"
        />
      </div>

      {(fieldError || formError) && (
        <p
          className={cn(
            "text-sm",
            formError?.includes("недоступен")
              ? "text-[var(--accent-pink)]"
              : "text-destructive",
          )}
          role="alert"
        >
          {fieldError ?? formError}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={loading}
        data-testid="login-submit"
      >
        {loading ? "Вход…" : "Войти"}
      </Button>
    </form>
  );
}
