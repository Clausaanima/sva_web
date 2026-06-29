import Link from "next/link";
import type { ReactNode } from "react";

import { StateIllustration } from "@/components/feedback/state-illustration";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  href?: string;
  actionLabel?: string;
  className?: string;
  "data-testid"?: string;
};

export function EmptyState({
  title,
  description,
  action,
  href,
  actionLabel,
  className,
  "data-testid": testId,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "sva-state-enter sva-state-panel mx-auto w-full max-w-md px-6 py-10 text-center",
        className,
      )}
      data-testid={testId}
    >
      <StateIllustration variant="empty" className="mb-5" />
      <h2
        className="text-lg font-normal text-foreground sm:text-xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {title}
      </h2>
      {description ? (
        <p className="home-body mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
        {action}
        {!action && href && actionLabel ? (
          <Link href={href} className={buttonVariants()} data-testid={`${testId}-action`}>
            {actionLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
