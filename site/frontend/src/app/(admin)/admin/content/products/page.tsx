import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AdminContentProductsPage() {
  return (
    <div
      className="flex min-h-[min(320px,40vh)] flex-col items-center justify-center gap-3 text-center"
      data-testid="admin-products-split-empty"
    >
      <p className="text-sm text-muted-foreground">
        Выберите товар в списке слева — карточка откроется здесь без перехода на
        другую страницу.
      </p>
      <p className="max-w-md text-xs text-muted-foreground">
        Отметьте несколько позиций чекбоксами для группового включения,
        отключения или смены категории.
      </p>
      <Link
        href="/admin/content/products/new"
        className={cn(buttonVariants({ variant: "outline" }), "mt-2")}
      >
        Добавить новый товар
      </Link>
    </div>
  );
}
