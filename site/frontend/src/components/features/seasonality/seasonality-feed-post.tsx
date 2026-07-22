"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { seasonalityImageSrc } from "@/lib/seasonality/fetch-seasonality";
import {
  seasonalitySectionLabel,
  type SeasonalitySectionId,
} from "@/lib/seasonality/sections";
import type { SeasonalityPost } from "@/lib/seasonality/types";
import { cn } from "@/lib/utils";

type SeasonalityArticleCardProps = {
  post: SeasonalityPost;
  variant?: "feed" | "compact";
  className?: string;
  onSectionClick?: (section: SeasonalitySectionId) => void;
};

function postTeaser(post: SeasonalityPost): string {
  const excerpt = post.excerpt?.trim();
  if (excerpt) return excerpt;
  const body = post.body?.trim() ?? "";
  return body.split(/\n\n/)[0]?.trim() ?? body;
}

export function SeasonalityArticleCard({
  post,
  variant = "feed",
  className,
  onSectionClick,
}: SeasonalityArticleCardProps) {
  const [expanded, setExpanded] = useState(false);
  const img = seasonalityImageSrc(post.image_url);
  const teaser = useMemo(() => postTeaser(post), [post]);
  const fullBody = post.body?.trim() ?? "";
  const hasMore =
    fullBody.length > 0 &&
    (fullBody.length > teaser.length + 20 || fullBody.split(/\n\n+/).length > 1);
  const section = (post.section ?? "season") as SeasonalitySectionId;

  return (
    <article
      className={cn("seasonality-article", className)}
      data-testid="seasonality-post-card"
    >
      <div className="seasonality-article__meta">
        {onSectionClick ? (
          <button
            type="button"
            className={cn(
              "seasonality-article__tag seasonality-article__tag--clickable",
              `seasonality-article__tag--${section}`,
            )}
            onClick={() => onSectionClick(section)}
          >
            {seasonalitySectionLabel(section)}
          </button>
        ) : (
          <span className={cn("seasonality-article__tag", `seasonality-article__tag--${section}`)}>
            {seasonalitySectionLabel(section)}
          </span>
        )}
      </div>

      <h3
        className={cn(
          "seasonality-article__title home-display font-medium leading-snug text-foreground",
          variant === "compact" ? "text-lg" : "text-xl",
        )}
      >
        {post.title}
      </h3>

      {img ? (
        <figure className="seasonality-article__figure">
          <div className="relative aspect-[2/1] w-full overflow-hidden rounded-md bg-muted/20">
            <Image
              src={img}
              alt=""
              fill
              className="object-cover object-center"
              sizes="(max-width: 768px) 100vw, 720px"
            />
          </div>
        </figure>
      ) : null}

      <div className="seasonality-article__body home-body text-sm leading-relaxed text-muted-foreground">
        {!expanded || !hasMore ? (
          <p>{teaser}</p>
        ) : (
          <div className="space-y-3 whitespace-pre-line">
            {fullBody.split(/\n\n+/).map((paragraph, i) => (
              <p key={i}>{paragraph.trim()}</p>
            ))}
          </div>
        )}
        {hasMore ? (
          <button
            type="button"
            className="mt-2 text-sm font-medium text-foreground underline-offset-2 hover:underline"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Свернуть" : "Подробнее"}
          </button>
        ) : null}
      </div>

      {post.flower_links.length > 0 ? (
        <footer className="seasonality-article__links">
          <p className="seasonality-article__links-label">Связанные позиции</p>
          <ul className="seasonality-article__links-list">
            {post.flower_links.map((link) => (
              <li key={`${link.href}-${link.label}`}>
                <Link
                  href={link.href}
                  className="seasonality-article__link"
                  prefetch={false}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </footer>
      ) : null}
    </article>
  );
}

/** @deprecated Используйте SeasonalityArticleCard */
export const SeasonalityFeedPost = SeasonalityArticleCard;
