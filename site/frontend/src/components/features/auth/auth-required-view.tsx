"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { StateIllustration } from "@/components/feedback/state-illustration";
import { buttonVariants } from "@/components/ui/button";
import {
  AUTH_GATE_COPY,
  loginUrl,
  parseAuthGateReason,
} from "@/lib/auth/access";
function AuthRequiredContent() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "/catalog";
  const reason = parseAuthGateReason(searchParams.get("reason"));
  const copy = AUTH_GATE_COPY[reason];

  return (
    <div
      className="sva-state-enter w-full max-w-md text-center"
      data-testid="auth-required"
    >
      <StateIllustration variant="empty" className="mb-5" />
      <h1
        className="mb-2 text-xl font-normal text-foreground sm:text-2xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {copy.title}
      </h1>
      <p className="home-body text-sm leading-relaxed text-muted-foreground">
        {copy.description}
      </p>
      <div className="mt-8 flex flex-col gap-2">
        <Link
          href={loginUrl(from)}
          className={buttonVariants()}
          data-testid="auth-required-login"
        >
          Войти в кабинет
        </Link>
        <Link
          href="/register"
          className={buttonVariants({ variant: "outline" })}
          data-testid="auth-required-register"
        >
          Оставить заявку на доступ
        </Link>
        <Link
          href="/catalog"
          className="mt-2 text-sm text-muted-foreground underline hover:text-foreground"
        >
          Продолжить просмотр каталога
        </Link>
      </div>
    </div>
  );
}

export function AuthRequiredView() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Загрузка…</p>}>
      <AuthRequiredContent />
    </Suspense>
  );
}
