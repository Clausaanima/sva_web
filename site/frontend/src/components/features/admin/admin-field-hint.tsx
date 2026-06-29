import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AdminFieldHintProps = {
  id?: string;
  children: ReactNode;
  className?: string;
};

export function AdminFieldHint({ id, children, className }: AdminFieldHintProps) {
  return (
    <p
      id={id}
      className={cn("text-xs text-muted-foreground", className)}
      role="note"
    >
      {children}
    </p>
  );
}

type AdminFieldLabelProps = {
  htmlFor: string;
  label: string;
  hint?: string;
  hintId?: string;
};

export function AdminFieldLabel({
  htmlFor,
  label,
  hint,
  hintId,
}: AdminFieldLabelProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {hint ? (
          <span
            className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-border text-[10px] text-muted-foreground"
            title={hint}
            aria-label={hint}
          >
            ?
          </span>
        ) : null}
      </label>
      {hint && hintId ? <AdminFieldHint id={hintId}>{hint}</AdminFieldHint> : null}
    </div>
  );
}
