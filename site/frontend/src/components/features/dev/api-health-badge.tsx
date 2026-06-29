"use client";

import { useQuery } from "@tanstack/react-query";

import { formatUserFacingError } from "@/lib/auth";
import { getApiBaseUrl } from "@/lib/api/env";

export function ApiHealthBadge() {
  const { data, error, isLoading, isError } = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await fetch(`${getApiBaseUrl()}/health`, {
        headers: { "X-Request-ID": crypto.randomUUID() },
      });
      if (!res.ok) {
        throw new Error(`Health ${res.status}`);
      }
      return (await res.json()) as { status?: string };
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <p className="text-xs text-muted-foreground">Проверка сервера…</p>
    );
  }

  if (isError) {
    return (
      <p className="text-xs text-destructive" role="status">
        {formatUserFacingError(error)}
      </p>
    );
  }

  const status =
    data && typeof data === "object" && "status" in data
      ? String((data as { status?: string }).status)
      : "ok";

  return (
    <p className="text-xs text-[var(--accent-green)]" role="status">
      Сервер: {status}
    </p>
  );
}
