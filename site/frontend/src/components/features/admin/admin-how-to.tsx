"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

type AdminHowToProps = {
  title?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
};

export function AdminHowTo({
  title = "Как пользоваться",
  children,
  defaultOpen = true,
  className,
}: AdminHowToProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={cn(
        "min-w-0 max-w-full overflow-hidden rounded-xl border border-border bg-muted/20 text-sm",
        className,
      )}
      data-testid="admin-how-to"
    >
      <button
        type="button"
        className="flex w-full min-w-0 items-center justify-between gap-2 px-3 py-3 text-left font-medium sm:px-4"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="min-w-0 break-words">{title}</span>
        <span className="shrink-0 text-muted-foreground" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open ? (
        <div className="min-w-0 space-y-2 break-words border-t border-border px-3 py-3 text-muted-foreground [overflow-wrap:anywhere] sm:px-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}
