"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { StateIllustration, type StateIllustrationVariant } from "./state-illustration";

export type ErrorStateProps = {
  title?: string;
  message: string;
  illustration?: StateIllustrationVariant;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  compact?: boolean;
  className?: string;
  "data-testid"?: string;
};

export function ErrorState({
  title = "Что-то пошло не так",
  message,
  illustration = "error",
  onRetry,
  retryLabel = "Попробовать снова",
  secondaryHref,
  secondaryLabel = "На главную",
  compact = false,
  className,
  "data-testid": testId,
}: ErrorStateProps) {
  if (compact) {
    return (
      <div
        className={cn("rounded-[var(--radius-lg)] border border-border px-4 py-3", className)}
        data-testid={testId}
        role="alert"
      >
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={onRetry}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            {retryLabel}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "sva-state-enter sva-state-panel mx-auto w-full max-w-md px-6 py-10 text-center",
        className,
      )}
      data-testid={testId}
      role="alert"
    >
      <StateIllustration variant={illustration} className="mb-5" />
      <p
        className="text-base font-medium text-foreground"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {title}
      </p>
      <p className="home-body mt-2 text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
        {onRetry ? (
          <Button type="button" onClick={onRetry}>
            <RefreshCw className="size-4" aria-hidden />
            {retryLabel}
          </Button>
        ) : null}
        {secondaryHref ? (
          <Link
            href={secondaryHref}
            className="text-sm text-foreground underline hover:text-muted-foreground"
          >
            {secondaryLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
