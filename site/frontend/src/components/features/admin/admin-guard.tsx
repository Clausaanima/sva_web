"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { AdminStaffProvider } from "@/lib/admin/staff-context";
import { cn } from "@/lib/utils";
import { checkStaffAccess, type StaffAccessStatus } from "@/lib/auth/staff-access";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<StaffAccessStatus | "loading">("loading");

  useEffect(() => {
    let cancelled = false;
    checkStaffAccess().then((result) => {
      if (cancelled) return;
      if (result.kind === "no_token") {
        const from = encodeURIComponent(pathname || "/admin");
        router.replace(`/login?from=${from}`);
        return;
      }
      setStatus(result);
    });
    return () => {
      cancelled = true;
    };
  }, [router, pathname]);

  if (status === "loading") {
    return (
      <p className="p-8 text-sm text-muted-foreground">Проверка доступа…</p>
    );
  }

  if (status.kind === "not_staff") {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8 text-sm">
        <h1 className="text-lg font-semibold">Нет доступа к админке</h1>
        <p className="text-muted-foreground">
          Вы вошли как клиент B2B. Админ-панель доступна только служебной учётке
          сотрудника SVA.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/catalog" className={cn(buttonVariants({ variant: "outline" }))}>
            В каталог
          </Link>
          <Link href="/login?from=/admin" className={cn(buttonVariants())}>
            Войти другим пользователем
          </Link>
        </div>
      </div>
    );
  }

  if (status.kind === "api_error") {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8 text-sm">
        <h1 className="text-lg font-semibold text-destructive">Ошибка админ-панели</h1>
        <p className="text-muted-foreground">{status.message}</p>
        <p className="text-muted-foreground">
          Не удалось связаться с сервером. Проверьте подключение к интернету и
          повторите попытку.
        </p>
        <button
          type="button"
          className={cn(buttonVariants({ variant: "outline" }))}
          onClick={() => window.location.reload()}
        >
          Повторить
        </button>
      </div>
    );
  }

  if (status.kind !== "staff") {
    return null;
  }

  return (
    <AdminStaffProvider adminRole={status.adminRole}>
      {children}
    </AdminStaffProvider>
  );
}
