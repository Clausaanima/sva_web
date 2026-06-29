import { cn } from "@/lib/utils";

export type FloralOrnamentVariant =
  | "vine-corner-tr"
  | "vine-corner-bl"
  | "vine-corner-tl"
  | "sprig"
  | "divider";

type SvaFloralOrnamentProps = {
  variant: FloralOrnamentVariant;
  className?: string;
  tone?: "green" | "magenta" | "pink" | "blend";
};

/**
 * Лёгкий ботанический орнамент SVA — тонкие контуры, без заливок-градиентов.
 * Дополняет бренд, не конкурирует с контентом.
 */
export function SvaFloralOrnament({
  variant,
  className,
  tone = "green",
}: SvaFloralOrnamentProps) {
  const toneClass =
    tone === "magenta"
      ? "text-[var(--accent-magenta)]"
      : tone === "pink"
        ? "text-[var(--accent-pink)]"
        : tone === "blend"
          ? "text-[var(--accent-green)]"
          : "text-[var(--accent-green)]";

  const shared = cn("home-floral-svg block", toneClass, className);

  if (variant === "divider") {
    return (
      <svg
        className={shared}
        viewBox="0 0 240 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <path
          d="M0 16h88"
          stroke="currentColor"
          strokeWidth="0.5"
          strokeLinecap="round"
          opacity="0.35"
        />
        <path
          d="M152 16h88"
          stroke="currentColor"
          strokeWidth="0.5"
          strokeLinecap="round"
          opacity="0.35"
        />
        <path
          d="M120 16c-8-10-18-10-26 0 8 10 18 10 26 0 8-10 18-10 26 0"
          stroke="currentColor"
          strokeWidth="0.55"
          strokeLinecap="round"
        />
        <circle cx="120" cy="16" r="3" fill="currentColor" opacity="0.2" />
        <path
          d="M108 10c-4-6-10-4-12 2M132 10c4-6 10-4 12 2"
          stroke="currentColor"
          strokeWidth="0.45"
          strokeLinecap="round"
          opacity="0.5"
        />
      </svg>
    );
  }

  if (variant === "sprig") {
    return (
      <svg
        className={shared}
        viewBox="0 0 48 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <path
          d="M24 76V18"
          stroke="currentColor"
          strokeWidth="0.55"
          strokeLinecap="round"
        />
        <path
          d="M24 52c-10-4-16-12-14-20 2-6 10-8 14-4M24 36c10-4 16-12 14-20-2-6-10-8-14-4"
          stroke="currentColor"
          strokeWidth="0.5"
          strokeLinecap="round"
        />
        <ellipse cx="11" cy="30" rx="5" ry="8" fill="currentColor" opacity="0.18" transform="rotate(-25 11 30)" />
        <ellipse cx="37" cy="30" rx="5" ry="8" fill="currentColor" opacity="0.14" transform="rotate(25 37 30)" />
        <circle cx="24" cy="12" r="4.5" stroke="currentColor" strokeWidth="0.45" opacity="0.55" />
        <circle cx="24" cy="12" r="1.5" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  const flipX = variant === "vine-corner-bl" || variant === "vine-corner-tl";
  const flipY = variant === "vine-corner-tl" || variant === "vine-corner-tr";

  return (
    <svg
      className={shared}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      style={{
        transform: `${flipX ? "scaleX(-1)" : ""} ${flipY ? "scaleY(-1)" : ""}`.trim() || undefined,
      }}
    >
      <path
        d="M8 108c28-22 12-58 38-78 18-14 42-8 54 10"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
      <path
        d="M38 30c6-12 18-10 22 2 4 10-4 18-14 14"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse cx="52" cy="22" rx="7" ry="11" fill="currentColor" opacity="0.16" transform="rotate(-20 52 22)" />
      <ellipse cx="28" cy="48" rx="6" ry="9" fill="currentColor" opacity="0.12" transform="rotate(35 28 48)" />
      <path
        d="M72 18c3 5 9 6 12 2"
        stroke="currentColor"
        strokeWidth="0.45"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="78" cy="14" r="5" stroke="currentColor" strokeWidth="0.45" opacity="0.45" />
      <circle cx="78" cy="14" r="1.8" fill="currentColor" opacity="0.3" />
      <path
        d="M90 28c2 4 0 9-5 10"
        stroke="currentColor"
        strokeWidth="0.4"
        strokeLinecap="round"
        opacity="0.4"
      />
    </svg>
  );
}
