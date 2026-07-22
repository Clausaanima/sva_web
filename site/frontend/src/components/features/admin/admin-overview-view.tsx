"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useAdminStaff } from "@/lib/admin/staff-context";
import { adminOverview, type AdminOverview } from "@/lib/api/admin-api";
import { cn } from "@/lib/utils";

export function AdminOverviewView() {
  const { canManageB2BFull } = useAdminStaff();
  const [stats, setStats] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canManageB2BFull) {
      return;
    }
    adminOverview()
      .then(setStats)
      .catch(() => setError("Не удалось загрузить сводку"));
  }, [canManageB2BFull]);

  if (!canManageB2BFull) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-muted-foreground max-w-xl">
          У вас роль «только коды доступа». Перейдите к списку пользователей, чтобы
          выдать или перевыпустить код B2B.
        </p>
        <Link href="/admin/users" className={cn(buttonVariants({ variant: "outline" }))}>
          К пользователям
        </Link>
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!stats) {
    return <p className="text-sm text-muted-foreground">Загрузка…</p>;
  }

  const cards = [
    {
      label: "Пользователи B2B",
      value: stats.users_total,
      href: "/admin/users",
      hint: `${stats.users_pending_activation} ждут активации`,
    },
    {
      label: "Контрагенты из 1С",
      value: stats.clients_total,
      href: "/admin/clients",
      hint: `${stats.clients_unlinked} без привязки`,
    },
    {
      label: "Менеджеры SVA",
      value: stats.managers_total ?? 0,
      href: "/admin/managers",
      hint: `${stats.managers_unlinked ?? 0} без пользователя`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded-xl border p-4 transition-colors hover:bg-muted/30"
          >
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{c.value}</p>
            <p className="mt-2 text-xs text-muted-foreground">{c.hint}</p>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/admin/users/new" className="underline">
          Создать пользователя
        </Link>
        <Link href="/admin/clients?unlinked=1" className="underline">
          Контрагенты без пользователя
        </Link>
        <Link href="/admin/managers?unlinked=1" className="underline">
          Менеджеры без пользователя
        </Link>
        <Link href="/admin/help" className="underline">
          Инструкция
        </Link>
      </div>
    </div>
  );
}
