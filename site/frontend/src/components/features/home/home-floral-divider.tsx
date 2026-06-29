import { SvaFloralOrnament } from "@/components/brand/sva-floral-ornament";

/** Классический разделитель секций. */
export function HomeFloralDivider() {
  return (
    <div
      className="home-floral-divider flex items-center gap-4 py-2"
      aria-hidden
      data-testid="home-floral-divider"
    >
      <span className="h-px min-w-0 flex-1 bg-border" />
      <SvaFloralOrnament variant="divider" tone="green" className="h-5 w-36 max-w-[40vw] shrink-0 sm:w-44" />
      <span className="h-px min-w-0 flex-1 bg-border" />
    </div>
  );
}
