"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import {
  CATALOG_PHOTO_PLACEHOLDER,
  catalogImageSrc,
} from "@/lib/catalog/image-url";
import {
  isCatalogImageLoaded,
  markCatalogImageLoaded,
} from "@/lib/catalog/image-load-cache";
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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(
    () => Boolean(resolved && isCatalogImageLoaded(resolved)),
  );

  const markLoaded = useCallback(() => {
    if (!resolved) {
      return;
    }
    markCatalogImageLoaded(resolved);
    setLoaded(true);
  }, [resolved]);

  useEffect(() => {
    setBroken(false);
    setLoaded(Boolean(resolved && isCatalogImageLoaded(resolved)));
  }, [resolved]);

  useLayoutEffect(() => {
    if (priority) {
      return;
    }
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      markLoaded();
    }
  }, [resolved, markLoaded, priority]);

  const usePlaceholder = !resolved || broken;
  const fitClass =
    fit === "contain" ? "object-contain object-center" : "object-cover object-center";

  if (usePlaceholder) {
    return (
      <div className={cn("relative size-full", className)} data-sva-media>
        <Image
        src={CATALOG_PHOTO_PLACEHOLDER}
        alt={alt || "Нет фото товара"}
        fill
        sizes={sizes}
        priority={priority}
        className="product-photo--placeholder object-cover object-center"
        aria-hidden={!alt}
      />
      </div>
    );
  }

  if (priority) {
    return (
      <div className={cn("relative size-full", className)} data-sva-media>
        <Image
        key={resolved}
        src={resolved}
        alt={alt}
        fill
        sizes={sizes}
        priority
        onLoad={() => {
          if (resolved) {
            markCatalogImageLoaded(resolved);
          }
        }}
        onError={() => setBroken(true)}
        className={fitClass}
      />
      </div>
    );
  }

  const showFade = !loaded;

  return (
    <div className={cn("relative size-full", className)} data-sva-media>
      {showFade ? <div aria-hidden className="absolute inset-0 bg-[#ececea]" /> : null}
      <Image
        key={resolved}
        ref={imgRef}
        src={resolved}
        alt={alt}
        fill
        sizes={sizes}
        loading="lazy"
        onLoad={markLoaded}
        onError={() => setBroken(true)}
        className={cn(
          fitClass,
          showFade ? "opacity-0" : "opacity-100",
          "transition-opacity duration-200",
        )}
      />
    </div>
  );
}
