import Image, { type ImageProps } from "next/image";

import { cn } from "@/lib/utils";

export const SVA_FLORA_LOGO_BLACK = "/brand/sva-flora-logo-black.png";
export const SVA_FLORA_LOGO_WHITE = "/brand/sva-flora-logo-white.png";

type SvaFloraLogoProps = {
  className?: string;
  priority?: boolean;
  /** Пропорции lockup ~ 3.5:1 при height 32px */
  width?: number;
  height?: number;
} & Pick<ImageProps, "sizes">;

const DEFAULT_WIDTH = 200;
const DEFAULT_HEIGHT = 48;

/**
 * Горизонтальный lockup SVA FLORA: чёрный на светлой теме, белый на тёмной.
 */
export function SvaFloraLogo({
  className,
  priority = false,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  sizes,
}: SvaFloraLogoProps) {
  const shared = {
    alt: "SVA Flora Group",
    width,
    height,
    sizes,
    priority,
    className: cn("h-auto w-auto object-contain object-left", className),
  };

  return (
    <>
      <Image
        {...shared}
        alt="SVA Flora Group"
        src={SVA_FLORA_LOGO_BLACK}
        className={cn(shared.className, "dark:hidden")}
      />
      <Image
        {...shared}
        alt="SVA Flora Group"
        src={SVA_FLORA_LOGO_WHITE}
        className={cn(shared.className, "hidden dark:block")}
      />
    </>
  );
}
