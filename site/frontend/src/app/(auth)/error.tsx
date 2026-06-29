"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/feedback/error-state";

export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      title="Не удалось открыть вход"
      message="Обновите страницу. Если ошибка повторяется — напишите менеджеру SVA."
      onRetry={reset}
      secondaryHref="/"
      secondaryLabel="На главную"
      className="max-w-sm border-0 bg-transparent"
    />
  );
}
