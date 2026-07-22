import Link from "next/link";

import { HomePhotoCover } from "@/components/features/home/home-photo-cover";
import { buttonVariants } from "@/components/ui/button";
import { WAREHOUSE_PHOTOS } from "@/lib/home/warehouse-photos";
import { cn } from "@/lib/utils";

export function HomeGuestPromoCta() {
  return (
    <section
      className="home-guest-cta home-fade-in overflow-hidden rounded-[var(--radius-lg)] border border-border"
      data-testid="home-promo-guest"
    >
      <div className="home-guest-cta__grid">
        <HomePhotoCover
          photo={WAREHOUSE_PHOTOS.roseTrolley}
          className="home-guest-cta__photo min-h-[11rem] sm:min-h-0"
          sizes="(max-width: 640px) 100vw, 40vw"
          overlay="dark"
        />
        <div className="home-guest-cta__body flex flex-col justify-center px-4 py-6 text-center sm:px-6 sm:py-7 sm:text-left">
          <p className="home-eyebrow mb-2">Для опта</p>
          <p className="home-body text-sm text-muted-foreground">
            Новинки и хиты — после входа. Каталог «В наличии» открыт.
          </p>
          <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row sm:justify-start">
            <Link href="/register" className={cn(buttonVariants({ size: "sm" }))}>
              Заявка на доступ
            </Link>
            <Link
              href="/login?from=/"
              className="text-sm text-muted-foreground underline hover:text-foreground"
            >
              Уже есть доступ
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
