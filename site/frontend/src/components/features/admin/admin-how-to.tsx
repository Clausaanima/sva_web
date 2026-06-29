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
        "rounded-xl border border-border bg-muted/20 text-sm",
        className,
      )}
      data-testid="admin-how-to"
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left font-medium"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>{title}</span>
        <span className="text-muted-foreground" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open ? (
        <div className="space-y-2 border-t border-border px-4 py-3 text-muted-foreground">
          {children}
        </div>
      ) : null}
    </section>
  );
}
