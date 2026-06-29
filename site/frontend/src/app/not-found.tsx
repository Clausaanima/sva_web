import Link from "next/link";

import { StateIllustration } from "@/components/feedback/state-illustration";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16">
      <div className="sva-state-enter w-full max-w-lg text-center">
        <StateIllustration variant="not-found" className="mb-6" />
        <h1
          className="mb-2 text-2xl font-normal text-foreground sm:text-3xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Страница не найдена
        </h1>
        <p className="home-body mx-auto mb-8 max-w-sm text-sm text-muted-foreground">
          Ссылка устарела или адрес набран с опечаткой. Вернитесь в каталог или на
          главную — закупки продолжатся без лишней суеты.
        </p>
        <div className="flex flex-col items-center justify-center gap-2 sm:flex-row">
          <Link href="/catalog" className={buttonVariants()}>
            В каталог
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            На главную
          </Link>
        </div>
      </div>
    </main>
  );
}
