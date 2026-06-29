import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  username?: string;
};

/** Служебный вход (staff) — не показываем кабинет покупателя demo и т.п. */
export function StaffShopNotice({ username }: Props) {
  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-xl border border-border bg-muted/20 p-6 text-sm">
      <h2 className="text-lg font-semibold">Служебный вход</h2>
      <p className="text-muted-foreground">
        Вы на сайте под учёткой{" "}
        <span className="font-medium text-foreground">{username ?? "staff"}</span>{" "}
        (админ SVA). Это не кабинет клиента B2B — заказы и профиль покупателя здесь не
        используются.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin" className={cn(buttonVariants())}>
          В админ-панель
        </Link>
        <Link href="/catalog" className={cn(buttonVariants({ variant: "outline" }))}>
          Каталог (просмотр)
        </Link>
      </div>
    </div>
  );
}
