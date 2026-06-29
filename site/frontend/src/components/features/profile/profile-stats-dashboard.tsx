"use client";

import Link from "next/link";
import { ArrowRight, Flower2, Package, ShoppingBag, TrendingUp } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { formatRubAmount } from "@/lib/cart/format";
import {
  ordersLabel,
  packsLabel,
  usePurchaseStats,
} from "@/lib/profile/stats-api";
import { cn } from "@/lib/utils";

function formatShortDate(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

function insightMessage(stats: {
  order_count: number;
  orders_last_90_days: number;
  total_amount_rub: number;
}): string {
  if (stats.order_count === 0) {
    return "Соберите первый заказ — здесь появится ваша статистика закупок.";
  }
  if (stats.orders_last_90_days >= 3) {
    return "Отличный ритм закупок — вы держите ассортимент в движении.";
  }
  if (stats.total_amount_rub >= 500_000) {
    return "Серьёзный объём за всё время — спасибо за доверие к SVA.";
  }
  return "Повторите удачные позиции из рейтинга — они уже доказали спрос у ваших клиентов.";
}

type StatCardProps = {
  icon: typeof ShoppingBag;
  label: string;
  value: string;
  hint?: string;
};

function StatCard({ icon: Icon, label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-background p-4">
      <div className="mb-2 flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ProfileStatsDashboard() {
  const { data: stats, isLoading, isError } = usePurchaseStats();

  if (isLoading) {
    return (
      <LoadingState
        title="Собираем вашу статистику"
        context="stats"
        className="max-w-none border-0 bg-transparent py-10"
        data-testid="profile-stats-loading"
      />
    );
  }

  if (isError || !stats) {
    return (
      <ErrorState
        title="Статистика недоступна"
        message="Не удалось загрузить сводку закупок. Обновите вкладку — данные подтянутся из ваших заказов."
        onRetry={() => window.location.reload()}
        className="max-w-none border-0 bg-transparent py-8"
      />
    );
  }

  const lastOrder = formatShortDate(stats.last_order_at);
  const top = stats.top_products;
  const maxQty = top[0]?.total_quantity ?? 1;
  const empty = stats.order_count === 0;

  return (
    <div className="space-y-5" data-testid="profile-stats">
      <section
        className={cn(
          "relative overflow-hidden rounded-[var(--radius-lg)] border p-5 sm:p-6",
          "border-[var(--accent-green)]/35 bg-gradient-to-br from-[var(--accent-green)]/20 via-background to-background",
        )}
      >
        <div className="relative z-[1]">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            За всё время
          </p>
          <p
            className="mt-1 text-3xl font-semibold tabular-nums sm:text-4xl"
            style={{ fontFamily: "var(--font-accent)" }}
            data-testid="stats-total-amount"
          >
            {empty ? "—" : formatRubAmount(stats.total_amount_rub)}
          </p>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            {insightMessage(stats)}
          </p>
          {lastOrder ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Последний заказ: {lastOrder}
            </p>
          ) : null}
        </div>
        <Flower2
          className="pointer-events-none absolute -right-4 -top-4 size-28 text-[var(--accent-green)]/15"
          aria-hidden
        />
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ShoppingBag}
          label="Заказов"
          value={empty ? "0" : String(stats.order_count)}
          hint={
            stats.orders_last_90_days > 0
              ? `${stats.orders_last_90_days} за 90 дней`
              : undefined
          }
        />
        <StatCard
          icon={Package}
          label="Упаковок"
          value={empty ? "0" : stats.total_packs.toLocaleString("ru-RU")}
          hint={empty ? undefined : packsLabel(stats.total_packs)}
        />
        <StatCard
          icon={TrendingUp}
          label="Средний чек"
          value={empty ? "—" : formatRubAmount(stats.average_order_rub)}
          hint={empty ? undefined : "на заказ"}
        />
        <StatCard
          icon={Flower2}
          label="В рейтинге"
          value={String(top.length)}
          hint="по количеству упаковок"
        />
      </div>

      <section className="rounded-[var(--radius-lg)] border border-border bg-background p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              className="text-lg font-normal"
              style={{ fontFamily: "var(--font-accent)" }}
            >
              Самые покупаемые
            </h2>
            <p className="text-xs text-muted-foreground">
              По сумме упаковок за всё время — удобно повторить удачный заказ
            </p>
          </div>
          {!empty ? (
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1 text-sm text-[var(--accent-green)] hover:underline"
            >
              В каталог
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </div>

        {top.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Пока нет данных — оформите заказ, и рейтинг появится автоматически.
          </p>
        ) : (
          <ul className="space-y-4">
            {top.map((item, index) => {
              const share = Math.round((item.total_quantity / maxQty) * 100);
              return (
                <li key={`${item.product_name}-${item.variant_label ?? ""}-${index}`}>
                  <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="min-w-0 font-medium">
                      <span className="mr-2 inline-flex size-5 items-center justify-center rounded-full bg-[var(--accent-green)]/15 text-xs tabular-nums text-[var(--accent-green)]">
                        {index + 1}
                      </span>
                      {item.product_name}
                      {item.variant_label ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {item.variant_label}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {item.total_quantity}{" "}
                      {packsLabel(item.total_quantity)} · {formatRubAmount(item.total_rub)}
                    </span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-muted"
                    role="presentation"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--accent-green)] transition-all"
                      style={{ width: `${Math.max(share, 8)}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    в {item.order_count} {ordersLabel(item.order_count)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/catalog" className={buttonVariants()} data-testid="stats-cta-catalog">
          Заказать снова
        </Link>
        <Link
          href="/transit"
          className={buttonVariants({ variant: "outline" })}
          data-testid="stats-cta-transit"
        >
          Смотреть «В пути»
        </Link>
        <Link
          href="/profile?tab=orders"
          className={buttonVariants({ variant: "ghost" })}
        >
          История заказов
        </Link>
      </div>
    </div>
  );
}
