"use client";

import { useEffect, useState } from "react";

import {
  pickLoadingTip,
  tipsForContext,
  type LoadingContext,
} from "@/lib/feedback/loading-tips";
import { cn } from "@/lib/utils";

import { StateIllustration } from "./state-illustration";

export type LoadingStateProps = {
  title?: string;
  hint?: string;
  context?: LoadingContext;
  /** Показывать ротацию подсказок из контекста */
  rotatingTips?: boolean;
  compact?: boolean;
  className?: string;
  "data-testid"?: string;
};

export function LoadingState({
  title = "Секунду…",
  hint,
  context = "generic",
  rotatingTips = true,
  compact = false,
  className,
  "data-testid": testId,
}: LoadingStateProps) {
  const tips = tipsForContext(context);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (!rotatingTips || tips.length < 2) {
      return;
    }
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [rotatingTips, tips.length]);

  const tip =
    hint ??
    (rotatingTips && tips.length > 0
      ? tips[tipIndex]
      : pickLoadingTip(context, 0));

  if (compact) {
    return (
      <div
        className={cn("flex items-center gap-3 py-2", className)}
        data-testid={testId}
        role="status"
        aria-live="polite"
      >
        <span className="sva-state-pulse-soft inline-flex gap-1" aria-hidden>
          <span className="sva-state-dot size-1.5 rounded-full bg-[var(--accent-green)]" />
          <span className="sva-state-dot size-1.5 rounded-full bg-[var(--accent-green)]" />
          <span className="sva-state-dot size-1.5 rounded-full bg-[var(--accent-magenta)]/60" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-foreground">{title}</p>
          {tip ? (
            <p className="text-xs text-muted-foreground">{tip}</p>
          ) : null}
        </div>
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
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <StateIllustration variant="loading" className="mb-5" />
      <p
        className="text-base font-medium text-foreground"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {title}
      </p>
      {tip ? (
        <p className="home-body mt-2 text-sm leading-relaxed text-muted-foreground">
          {tip}
        </p>
      ) : null}
    </div>
  );
}
