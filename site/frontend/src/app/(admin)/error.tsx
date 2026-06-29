"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin route error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md space-y-4 p-8">
      <h1 className="text-lg font-semibold">Сбой страницы админки</h1>
      <p className="text-sm text-muted-foreground">
        Попробуйте обновить страницу. Если ошибка повторяется — остановите dev-сервер,
        удалите папку <code className="rounded bg-muted px-1">site/frontend/.next</code> и
        снова выполните <code className="rounded bg-muted px-1">npm run dev</code>.
      </p>
      <Button type="button" onClick={reset}>
        Повторить
      </Button>
    </div>
  );
}
