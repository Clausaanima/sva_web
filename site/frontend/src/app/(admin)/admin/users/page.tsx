import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AdminUsersPage() {
  return (
    <div
      className="flex min-h-[min(280px,35vh)] flex-col items-center justify-center gap-3 text-center"
      data-testid="admin-users-split-empty"
    >
      <p className="text-sm text-muted-foreground">
        Выберите пользователя в списке слева — карточка откроется здесь.
      </p>
      <Link
        href="/admin/users/new"
        className={cn(buttonVariants({ variant: "outline" }), "mt-2")}
      >
        Создать пользователя
      </Link>
    </div>
  );
}
