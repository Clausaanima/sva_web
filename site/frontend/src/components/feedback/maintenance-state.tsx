"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { StateIllustration } from "./state-illustration";

export type MaintenanceStateProps = {
  /** Режим техработ включён (иначе — «всё уже работает»). */
  active: boolean;
  message: string;
  eta?: string | null;
  className?: string;
};

export function MaintenanceState({
  active,
  message,
  eta,
  className,
}: MaintenanceStateProps) {
  if (!active) {
    return (
      <main
        className={cn(
          "flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16",
          className,
        )}
        data-testid="maintenance-inactive"
      >
        <div className="sva-state-enter w-full max-w-md text-center">
          <StateIllustration variant="loading" className="mb-6" />
          <h1
            className="mb-2 text-2xl font-normal text-foreground"
            style={{ fontFamily: "var(--font-accent)" }}
          >
            Платформа доступна
          </h1>
          <p className="home-body text-sm text-muted-foreground">
            Режим техработ выключен. Можно вернуться к закупкам.
          </p>
          <Link href="/catalog" className={cn(buttonVariants(), "mt-8 inline-flex")}>
            В каталог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className={cn(
        "flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16",
        className,
      )}
      data-testid="maintenance-active"
    >
      <div className="sva-state-enter sva-state-panel w-full max-w-lg px-6 py-10 text-center">
        <StateIllustration variant="maintenance" className="mb-5" />
        <h1
          className="text-xl font-normal text-foreground sm:text-2xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Короткая пауза на обновление
        </h1>
        <p className="home-body mt-3 text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>
        {eta ? (
          <p className="mt-3 text-sm font-medium text-foreground">
            Ориентир: {eta}
          </p>
        ) : null}
        <p className="home-body mt-4 text-xs text-muted-foreground">
          Срочный вопрос по отгрузке — свяжитесь с вашим менеджером SVA по привычным
          каналам. Мы на связи.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
          <button
            type="button"
            className={buttonVariants({ variant: "outline" })}
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="size-4" aria-hidden />
            Проверить снова
          </button>
        </div>
      </div>
    </main>
  );
}
