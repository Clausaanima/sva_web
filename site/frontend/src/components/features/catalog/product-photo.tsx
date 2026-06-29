"use client";

import Image from "next/image";

import { catalogImageSrc } from "@/lib/catalog/image-url";
import { cn } from "@/lib/utils";

type ProductPhotoProps = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** PDP: contain — целиком без обрезки; карточки каталога: cover */
  fit?: "cover" | "contain";
};

export function ProductPhoto({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px",
  priority = false,
  fit = "cover",
}: ProductPhotoProps) {
  const resolved = catalogImageSrc(src);

  if (!resolved) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-[color-mix(in_srgb,var(--surface)_88%,var(--background))]",
          className,
        )}
        aria-hidden
      >
        <span className="px-3 text-center text-[11px] leading-snug text-muted-foreground">
          Фото скоро
        </span>
      </div>
    );
  }

  return (
    <Image
      src={resolved}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn(
        fit === "contain" ? "object-contain object-center" : "object-cover object-center",
        className,
      )}
    />
  );
}
