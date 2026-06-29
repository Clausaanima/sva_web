import { SvaFloralOrnament } from "@/components/brand/sva-floral-ornament";
import { cn } from "@/lib/utils";

export type StateIllustrationVariant =
  | "loading"
  | "error"
  | "empty"
  | "not-found"
  | "offline"
  | "maintenance";

type StateIllustrationProps = {
  variant: StateIllustrationVariant;
  className?: string;
};

function LoadingDots() {
  return (
    <div className="flex items-center justify-center gap-1.5" aria-hidden>
      <span className="sva-state-dot size-2 rounded-full bg-[var(--accent-green)]" />
      <span className="sva-state-dot size-2 rounded-full bg-[var(--accent-green)]" />
      <span className="sva-state-dot size-2 rounded-full bg-[var(--accent-magenta)]/70" />
    </div>
  );
}

/** Центральная иллюстрация для панелей состояния. */
export function StateIllustration({ variant, className }: StateIllustrationProps) {
  return (
    <div
      className={cn(
        "sva-state-float mx-auto flex flex-col items-center gap-3",
        className,
      )}
      aria-hidden
    >
      <SvaFloralOrnament
        variant="divider"
        tone="blend"
        className="h-5 w-32 max-w-[70vw] opacity-80 sm:w-40"
      />
      {variant === "loading" ? <LoadingDots /> : null}
      {variant === "error" ? (
        <svg
          className="size-10 text-[var(--accent-magenta)]/75"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="0.75" opacity="0.35" />
          <path
            d="M14 14l12 12M26 14L14 26"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      {variant === "empty" ? (
        <svg
          className="size-11 text-[var(--accent-green)]"
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M10 18c0-5 4-9 12-9s12 4 12 9v14H10V18z"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinejoin="round"
            opacity="0.5"
          />
          <path
            d="M16 32h12"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.4"
          />
          <path
            d="M22 9v4M18 11l4 2M26 11l-4 2"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      {variant === "not-found" ? (
        <span
          className="font-normal tabular-nums text-4xl tracking-tight text-muted-foreground/80"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          404
        </span>
      ) : null}
      {variant === "offline" ? (
        <svg
          className="size-10 text-muted-foreground"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8 26c4-6 10-9 12-9s8 3 12 9"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path d="M6 30h28" stroke="currentColor" strokeWidth="0.75" strokeLinecap="round" />
          <path
            d="M14 18l12 12"
            stroke="var(--accent-magenta)"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      ) : null}
      {variant === "maintenance" ? (
        <svg
          className="size-11 text-[var(--accent-green)]"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="24"
            cy="24"
            r="20"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.25"
          />
          <path
            d="M24 14v6M24 28v6"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.5"
          />
          <path
            d="M18 24h-4M34 24h-4"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.5"
          />
          <path
            d="M30 18l2.5 2.5M15.5 32.5L18 35M30 30l2.5-2.5M15.5 15.5L18 18"
            stroke="var(--accent-magenta)"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M24 32c-4 0-7-2.5-7-6s3-6 7-6 7 2.5 7 6-3 6-7 6z"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          <path
            d="M24 20v-2M22 18h4"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
    </div>
  );
}
