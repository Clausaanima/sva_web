import Image from "next/image";

import { cn } from "@/lib/utils";

/** Фирменный знак SVA Flora (белый на прозрачном). */
export const SVA_FLORA_MARK = "/brand/sva-flora-mark-white.png";

/** @deprecated Используйте `SVA_FLORA_MARK`. */
export const SVA_FLORA_LOGO_BLACK = SVA_FLORA_MARK;
/** @deprecated Используйте `SVA_FLORA_MARK`. */
export const SVA_FLORA_LOGO_WHITE = SVA_FLORA_MARK;

type SvaFloraLogoProps = {
  className?: string;
  priority?: boolean;
  /** Квадратный знак ~1:1 */
  width?: number;
  height?: number;
};

/**
 * Фирменный знак SVA Flora без надписей.
 * На светлом фоне — чёрный, на тёмном — белый.
 */
export function SvaFloraLogo({
  className,
  priority = false,
  width = 48,
  height = 48,
}: SvaFloraLogoProps) {
  return (
    <Image
      src={SVA_FLORA_MARK}
      alt="SVA Flora Group"
      width={width}
      height={height}
      priority={priority}
      className={cn(
        "h-auto w-auto shrink-0 object-contain",
        "brightness-0 dark:brightness-100",
        className,
      )}
    />
  );
}
