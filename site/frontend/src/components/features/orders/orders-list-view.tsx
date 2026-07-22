"use client";

import { useEffect, useMemo, useState } from "react";

import { OrderHistoryRow } from "@/components/features/orders/order-history-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import { useOrdersList } from "@/lib/orders/api";
import { ORDER_STATUS_FILTER_OPTIONS } from "@/lib/orders/order-status";

const inputClass =
  "min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

const ORDERS_PAGE_SIZE = 20;

function formatOrderDate(iso: string | undefined): string {
  if (!iso) {
    return "—";
  }
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function orderNumber(order: {
  id?: string;
  external_number_1c?: string | null;
  external_id_1c?: string | null;
}): string {
  if (order.external_number_1c) {
    return order.external_number_1c;
  }
  if (order.id) {
    return order.id.slice(0, 8).toUpperCase();
  }
  return "—";
}

type OrdersListViewProps = {
  embedded?: boolean;
};

export function OrdersListView({ embedded = false }: OrdersListViewProps) {
  const { data: orders, isLoading, isError, error, refetch } = useOrdersList();
  const [statusFilter, setStatusFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(ORDERS_PAGE_SIZE);

  const filtered = useMemo(() => {
    const list = orders ?? [];
    if (!statusFilter) {
      return list;
    }
    return list.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  useEffect(() => {
    setVisibleCount(ORDERS_PAGE_SIZE);
  }, [statusFilter]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  if (isLoading) {
    return (
      <LoadingState
        title="Собираем историю заказов"
        context="orders"
        className="max-w-none border-0 bg-transparent py-8"
      />
    );
  }

  if (isError) {
    return (
      <ErrorState
        {...recoveryErrorProps("orders", error, () => refetch())}
        className="max-w-none border-0 bg-transparent py-6"
      />
    );
  }

  if ((orders?.length ?? 0) === 0) {
    return (
      <EmptyState
        title="Заказов пока нет"
        description="Соберите первую поставку в каталоге — здесь появятся номера, статусы и состав."
        href="/catalog"
        actionLabel="Перейти в каталог"
        className="max-w-none border-0 bg-transparent py-6"
        data-testid="orders-empty"
      />
    );
  }

  return (
    <div data-testid="orders-list">
      {!embedded ? (
        <h1
          className="mb-4 text-2xl font-normal sm:text-3xl"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Мои заказы
        </h1>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="order-status-filter">
          Фильтр по статусу
        </label>
        <select
          id="order-status-filter"
          className={inputClass}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {ORDER_STATUS_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">
          Показано: {filtered.length} из {orders?.length ?? 0}
        </span>
      </div>

      <ul className="flex flex-col divide-y divide-border">
        {filtered.length === 0 ? (
          <li className="py-6">
            <EmptyState
              title="Нет заказов с таким статусом"
              description="Сбросьте фильтр или выберите другой статус в списке."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStatusFilter("")}
                >
                  Сбросить фильтр
                </Button>
              }
              className="max-w-none border-0 bg-transparent py-4"
              data-testid="orders-filter-empty"
            />
          </li>
        ) : (
          visible.map((order) => (
            <OrderHistoryRow
              key={order.id}
              order={order}
              orderNumber={orderNumber(order)}
              formattedDate={formatOrderDate(order.created_at)}
            />
          ))
        )}
      </ul>

      {filtered.length > 0 && hasMore ? (
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full sm:w-auto"
          data-testid="orders-load-more"
          onClick={() => setVisibleCount((n) => n + ORDERS_PAGE_SIZE)}
        >
          Показать ещё ({filtered.length - visibleCount})
        </Button>
      ) : null}
    </div>
  );
}
