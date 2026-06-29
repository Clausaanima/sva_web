"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/feedback/error-state";

export default function RootError({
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
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <ErrorState
        title="Сбой на странице"
        message="Мы уже видим ошибку в консоли. Попробуйте обновить экран — обычно этого достаточно. Если повторится, напишите менеджеру SVA."
        illustration="error"
        onRetry={reset}
        retryLabel="Обновить страницу"
        secondaryHref="/"
        secondaryLabel="На главную"
      />
    </main>
  );
}
