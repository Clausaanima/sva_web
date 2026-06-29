import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export function HomeGuestPromoCta() {
  return (
    <section
      className="home-fade-in rounded-[var(--radius-lg)] border border-dashed border-border px-4 py-6 text-center sm:py-7"
      data-testid="home-promo-guest"
    >
      <p className="home-body text-sm text-muted-foreground">
        Подборки новинок и популярных позиций — после входа. Пока можно смотреть каталог «В наличии».
      </p>
      <div className="mt-3 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <Link href="/register" className={buttonVariants({ size: "sm" })}>
          Заявка на доступ
        </Link>
        <Link
          href="/login?from=/"
          className="text-sm text-muted-foreground underline hover:text-foreground"
        >
          Уже есть доступ
        </Link>
      </div>
    </section>
  );
}
