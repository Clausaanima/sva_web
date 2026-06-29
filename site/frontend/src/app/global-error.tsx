"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import "./globals.css";

export default function GlobalError({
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
    <html lang="ru">
      <body className="antialiased">
        <main className="flex min-h-screen items-center justify-center bg-background px-4">
          <ErrorState
            title="Сбой приложения"
            message="Что-то пошло не так на уровне всего сайта. Попробуйте обновить — мы уже смотрим лог."
            onRetry={reset}
            secondaryHref="/"
            secondaryLabel="На главную"
          />
        </main>
      </body>
    </html>
  );
}
