"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useAdminStaff } from "@/lib/admin/staff-context";
import { cn } from "@/lib/utils";

export function ContentAccessGuard({ children }: { children: React.ReactNode }) {
  const { canManageContent } = useAdminStaff();

  if (!canManageContent) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-sm">
        <h1 className="text-lg font-semibold">Нет доступа к контенту</h1>
        <p className="text-muted-foreground">
          Ваша учётная запись может управлять только кодами доступа B2B. Раздел
          «Контент сайта» доступен с полными правами администратора.
        </p>
        <Link href="/admin" className={cn(buttonVariants({ variant: "outline" }))}>
          К обзору B2B
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
