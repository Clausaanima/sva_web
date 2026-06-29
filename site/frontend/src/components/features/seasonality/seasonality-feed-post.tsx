"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { seasonalityImageSrc } from "@/lib/seasonality/fetch-seasonality";
import type { SeasonalityPost } from "@/lib/seasonality/types";
import { cn } from "@/lib/utils";

const COLLAPSED_LINES = 5;

type SeasonalityFeedPostProps = {
  post: SeasonalityPost;
  /** feed — полная лента; compact — тизер на главной */
  variant?: "feed" | "compact";
  className?: string;
};

function postTeaser(post: SeasonalityPost): string {
  const excerpt = post.excerpt?.trim();
  if (excerpt) return excerpt;
  const body = post.body?.trim() ?? "";
  const firstBlock = body.split(/\n\n/)[0]?.trim() ?? body;
  return firstBlock;
}

export function SeasonalityFeedPost({
  post,
  variant = "feed",
  className,
}: SeasonalityFeedPostProps) {
  const [expanded, setExpanded] = useState(false);
  const img = seasonalityImageSrc(post.image_url);
  const teaser = useMemo(() => postTeaser(post), [post]);
  const fullBody = post.body?.trim() ?? "";
  const hasMore =
    fullBody.length > 0 &&
    (fullBody.length > teaser.length + 20 || fullBody.split(/\n\n+/).length > 1);

  const collapsedLines = variant === "compact" ? 3 : COLLAPSED_LINES;

  return (
    <article
      className={cn(
        "seasonality-feed-post overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className,
      )}
      data-testid="seasonality-post-card"
    >
      {/* Шапка поста — как в соцсетях */}
      <header className="flex items-center gap-3 border-b border-border/60 px-4 py-3 sm:px-5">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-green)]/15 text-sm font-semibold text-[var(--accent-green)]"
          aria-hidden
        >
          S
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">SVA Flora</p>
          <p className="text-xs text-muted-foreground">Сезонность · актуальный апдейт</p>
        </div>
      </header>

      {img ? (
        <div className="relative aspect-[16/4] w-full bg-muted/20">
          <Image
            src={img}
            alt=""
            fill
            className="object-cover object-center"
            sizes="(max-width: 768px) 100vw, 720px"
            priority={variant === "feed"}
          />
        </div>
      ) : null}

      <div
        className={cn(
          "grid gap-0",
          post.flower_links.length > 0 && "lg:grid-cols-[minmax(0,1fr)_minmax(10.5rem,14rem)]",
        )}
      >
        {/* Основной контент */}
        <div className="min-w-0 px-4 py-4 sm:px-5 sm:py-5">
          <h3
            className={cn(
              "home-display font-medium leading-snug text-foreground",
              variant === "compact" ? "text-lg" : "text-xl sm:text-2xl",
            )}
          >
            {post.title}
          </h3>

          <div className="mt-3 space-y-3">
            {!expanded ? (
              <p
                className="home-body text-sm leading-relaxed text-muted-foreground"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: collapsedLines,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {teaser}
              </p>
            ) : (
              <div className="home-body space-y-3 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                {fullBody.split(/\n\n+/).map((paragraph, i) => (
                  <p key={i}>{paragraph.trim()}</p>
                ))}
              </div>
            )}

            {hasMore ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-medium text-foreground transition-colors hover:text-[var(--accent-green)]"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? "Свернуть" : "Читать полностью"}
                <ChevronDown
                  className={cn("size-4 transition-transform", expanded && "rotate-180")}
                  aria-hidden
                />
              </button>
            ) : null}
          </div>

          {/* Мобильная полоса ссылок — под текстом */}
          {post.flower_links.length > 0 ? (
            <aside
              className="mt-4 border-t border-border/60 pt-4 lg:hidden"
              aria-label="Цветы в подборке"
            >
              <FlowerLinksSidebar links={post.flower_links} mobile />
            </aside>
          ) : null}
        </div>

        {/* Боковая колонка — десктоп */}
        {post.flower_links.length > 0 ? (
          <aside
            className="hidden border-l border-border/60 bg-muted/20 px-3 py-4 lg:block"
            aria-label="Цветы в подборке"
          >
            <FlowerLinksSidebar links={post.flower_links} sticky />
          </aside>
        ) : null}
      </div>
    </article>
  );
}

function FlowerLinksSidebar({
  links,
  mobile = false,
  sticky = false,
}: {
  links: SeasonalityPost["flower_links"];
  mobile?: boolean;
  sticky?: boolean;
}) {
  return (
    <nav
      className={cn(sticky && "lg:sticky lg:top-20")}
      aria-label="Ссылки на цветы"
    >
      <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        В подборке
      </p>
      <ul
        className={cn(
          "flex flex-wrap gap-2",
          mobile &&
            "flex-nowrap overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`} className={mobile ? "shrink-0" : undefined}>
            <Link
              href={link.href}
              className="inline-block rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground transition-colors hover:border-foreground hover:bg-muted/50 whitespace-nowrap"
            >
              <span className="text-muted-foreground" aria-hidden>
                #{" "}
              </span>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
