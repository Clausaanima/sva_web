"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/feedback/error-state";

export default function ShopError({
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
        title="Раздел временно недоступен"
        message="Попробуйте обновить страницу или вернитесь в каталог через минуту."
        onRetry={reset}
        secondaryHref="/catalog"
        secondaryLabel="В каталог"
        className="max-w-none"
      />
    </div>
  );
}
