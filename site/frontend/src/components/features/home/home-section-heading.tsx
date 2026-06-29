import { cn } from "@/lib/utils";

type HomeSectionHeadingProps = {
  id?: string;
  title: string;
  subtitle?: string;
  className?: string;
  align?: "left" | "center";
};

export function HomeSectionHeading({
  id,
  title,
  subtitle,
  className,
  align = "left",
}: HomeSectionHeadingProps) {
  return (
    <header
      className={cn(
        "mb-5",
        align === "center" && "text-center",
        className,
      )}
    >
      <h2
        id={id}
        className="home-display text-xl font-normal sm:text-2xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {title}
      </h2>
      {subtitle ? (
        <p className="home-body mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
