import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button";

export function ProductNotFound() {
  return (
    <div className="px-3 py-6 md:px-4">
      <EmptyState
        title="Товар не найден"
        description="Позиция могла закончиться на складе или ссылка устарела. В каталоге всегда актуальный срез остатков SVA."
        action={
          <Link href="/catalog" className={buttonVariants()}>
            Вернуться в каталог
          </Link>
        }
        className="max-w-lg"
        data-testid="product-not-found"
      />
    </div>
  );
}
