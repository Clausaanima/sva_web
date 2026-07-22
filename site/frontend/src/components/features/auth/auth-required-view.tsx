"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  AUTH_GATE_COPY,
  loginUrl,
  parseAuthGateReason,
} from "@/lib/auth/access";
import { safeReturnPath } from "@/lib/auth/safe-return-path";

function AuthRequiredContent() {
  const searchParams = useSearchParams();
  const from = safeReturnPath(searchParams.get("from"));
  const reason = parseAuthGateReason(searchParams.get("reason"));
  const copy = AUTH_GATE_COPY[reason];

  return (
    <div className="sva-state-enter w-full" data-testid="auth-required">
      <h1 className="auth-page__title">{copy.title}</h1>
      <p className="auth-page__lead">{copy.description}</p>
      <div className="auth-actions auth-actions--split">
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
      </div>
    </div>
  );
}

export function AuthRequiredView() {
  return (
    <Suspense fallback={<p className="auth-page__lead">Загрузка…</p>}>
      <AuthRequiredContent />
    </Suspense>
  );
}
