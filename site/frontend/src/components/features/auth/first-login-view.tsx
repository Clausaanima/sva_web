"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { activateAccessCode, previewAccessCode } from "@/lib/api/access-code-api";
import { ApiError } from "@/lib/api/client";
import {
  formatAccessCodeInput,
  normalizeAccessCodeForApi,
} from "@/lib/auth/format-access-code";
const fieldClass =
  "w-full min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

export function FirstLoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<1 | 2>(1);
  const [code, setCode] = useState("");
  const [username, setUsername] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fromUrl = searchParams.get("code");
    if (fromUrl) {
      setCode(formatAccessCodeInput(fromUrl));
    }
  }, [searchParams]);

  async function onCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalized = normalizeAccessCodeForApi(code);
    if (normalized.length < 13) {
      setError("Введите код полностью (формат SVFA-XXXX-XXXX)");
      return;
    }
    setLoading(true);
    try {
      const prev = await previewAccessCode(normalized);
      setUsername(prev.username);
      setStep(2);
    } catch (err) {
      setError(mapCodeError(err));
    } finally {
      setLoading(false);
    }
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError("Пароль не короче 10 символов");
      return;
    }
    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      setError("Пароль должен содержать буквы и цифры");
      return;
    }
    if (password !== password2) {
      setError("Пароли не совпадают");
      return;
    }
    if (!agree) {
      setError("Подтвердите согласие с политикой и условиями");
      return;
    }
    setLoading(true);
    try {
      await activateAccessCode(normalizeAccessCodeForApi(code), password);
      router.replace("/catalog");
      router.refresh();
    } catch (err) {
      setError(mapCodeError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-4 text-left">
      <p className="text-sm text-muted-foreground">
        {step === 1
          ? "Введите код доступа, который вам отправил менеджер SVA."
          : "Задайте пароль для входа в кабинет."}
      </p>

      {step === 1 ? (
        <form className="space-y-4" onSubmit={onCodeSubmit}>
          <div className="space-y-1.5">
            <label htmlFor="access-code" className="text-sm text-muted-foreground">
              Код доступа
            </label>
            <input
              id="access-code"
              className={fieldClass}
              value={code}
              onChange={(e) => setCode(formatAccessCodeInput(e.target.value))}
              placeholder="SVFA-XXXX-XXXX"
              autoComplete="off"
              data-testid="welcome-code"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading} data-testid="welcome-next">
            {loading ? "Проверка…" : "Далее"}
          </Button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={onPasswordSubmit}>
          <p className="text-sm">
            Логин: <strong>{username}</strong>
          </p>
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-sm text-muted-foreground">
              Новый пароль
            </label>
            <input
              id="new-password"
              type="password"
              className={fieldClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              data-testid="welcome-password"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="new-password2" className="text-sm text-muted-foreground">
              Повтор пароля
            </label>
            <input
              id="new-password2"
              type="password"
              className={fieldClass}
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-1"
            />
            <span>
              Согласен с{" "}
              <Link href="/privacy" className="underline">
                политикой ПДн
              </Link>{" "}
              и{" "}
              <Link href="/terms" className="underline">
                условиями
              </Link>
            </span>
          </label>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            className="w-full"
            disabled={loading}
            data-testid="welcome-submit"
          >
            {loading ? "Сохранение…" : "Открыть кабинет"}
          </Button>
          <button
            type="button"
            className="text-sm text-muted-foreground underline"
            onClick={() => setStep(1)}
          >
            Изменить код
          </button>
        </form>
      )}

      <Link href="/login" className="block text-center text-sm text-muted-foreground underline">
        Уже есть пароль — войти
      </Link>
    </div>
  );
}

function mapCodeError(err: unknown): string {
  if (err instanceof ApiError) {
    const sub = err.body.subcode;
    if (sub === "ACCESS_CODE_EXPIRED") return "Срок действия кода истёк. Запросите новый у менеджера.";
    if (sub === "USER_NOT_APPROVED") return "Доступ ещё не открыт. Дождитесь менеджера SVA.";
    if (sub === "ACCESS_CODE_INVALID") return "Код не найден. Проверьте ввод или запросите новый.";
  }
  return "Не удалось выполнить операцию. Попробуйте снова или свяжитесь с менеджером.";
}
