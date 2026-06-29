import { cn } from "@/lib/utils";

type InlineBusyProps = {
  label?: string;
  className?: string;
};

/** Тонкая полоска «обновляем» без блокировки экрана. */
export function InlineBusy({ label = "Обновляем данные…", className }: InlineBusyProps) {
  return (
    <p
      className={cn(
        "mb-2 flex items-center gap-2 text-xs text-muted-foreground",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <span className="inline-flex gap-0.5" aria-hidden>
        <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-green)]" />
        <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-green)]" />
        <span className="sva-state-dot size-1 rounded-full bg-[var(--accent-magenta)]/50" />
      </span>
      {label}
    </p>
  );
}
