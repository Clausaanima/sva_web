"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/feedback/error-state";

export default function AccountError({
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
    <div className="px-3 py-8 md:px-4">
      <ErrorState
        title="Кабинет временно недоступен"
        message="Не удалось отобразить кабинет или заказы. Обновите страницу — данные на месте."
        onRetry={reset}
        secondaryHref="/catalog"
        secondaryLabel="В каталог"
        className="max-w-none"
      />
    </div>
  );
}
