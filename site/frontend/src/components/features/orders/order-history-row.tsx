"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import {
  OrderChangesPanel,
  OrderStatusTimeline,
} from "@/components/features/orders/order-detail-panels";
import { OrderLinesPanel } from "@/components/features/orders/order-lines-panel";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { formatRubAmount } from "@/lib/cart/format";
import { useOrderDetail, type Order } from "@/lib/orders/api";
import {
  orderStatusLabel,
  orderStatusTone,
  orderTypeLabel,
} from "@/lib/orders/order-status";
import { cn } from "@/lib/utils";

const toneClass: Record<string, string> = {
  default: "bg-muted text-foreground",
  success: "bg-[var(--accent-green)]/15 text-[var(--accent-green)]",
  warning: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  danger: "bg-destructive/15 text-destructive",
  muted: "bg-muted text-muted-foreground",
};

type OrderHistoryRowProps = {
  order: Order;
  orderNumber: string;
  formattedDate: string;
};

export function OrderHistoryRow({
  order,
  orderNumber,
  formattedDate,
}: OrderHistoryRowProps) {
  const [expanded, setExpanded] = useState(false);
  const { data: detail, isLoading, isError } = useOrderDetail(
    expanded ? order.id : undefined,
  );

  const tone = orderStatusTone(order.status ?? "");
  const lines = detail?.items ?? [];

  return (
    <li
      className="rounded-[var(--radius-lg)] border border-border bg-background p-4"
      data-testid="order-row"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium tabular-nums">№ {orderNumber}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formattedDate}
            {order.client_name ? ` · ${order.client_name}` : null}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            toneClass[tone],
          )}
        >
          {orderStatusLabel(order.status ?? "")}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Тип</dt>
          <dd>{orderTypeLabel(order.order_type ?? "regular")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Сумма</dt>
          <dd className="font-semibold tabular-nums">
            {formatRubAmount(order.final_amount_rub ?? 0)}
          </dd>
        </div>
        {order.delivery_date ? (
          <div>
            <dt className="text-muted-foreground">Доставка</dt>
            <dd>
              {order.delivery_type === "express"
                ? `Экспресс 2–3 ч · ${order.delivery_date}`
                : (
                    <>
                      {order.delivery_date}
                      {order.delivery_slot === "first_half"
                        ? " · до 14:00"
                        : order.delivery_slot === "second_half"
                          ? " · после 14:00"
                          : null}
                    </>
                  )}
            </dd>
          </div>
        ) : null}
      </dl>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-3 h-8 gap-1 px-2 text-muted-foreground"
        aria-expanded={expanded}
        data-testid="order-toggle-lines"
        onClick={() => setExpanded((v) => !v)}
      >
        <ChevronDown
          className={cn("size-4 transition-transform", expanded && "rotate-180")}
          aria-hidden
        />
        {expanded ? "Скрыть состав" : "Показать состав"}
      </Button>

      {expanded ? (
        isLoading ? (
          <LoadingState
            title="Состав заказа"
            context="orders"
            compact
            className="mt-2 border-0 bg-transparent p-0"
          />
        ) : isError ? (
          <ErrorState
            title="Состав не загрузился"
            message="Раскройте заказ ещё раз через минуту."
            compact
            className="mt-2"
          />
        ) : (
          <>
            <OrderLinesPanel lines={lines} />
            <OrderStatusTimeline entries={detail?.status_history ?? []} />
            <OrderChangesPanel
              changes={detail?.changes ?? []}
              customerComment={detail?.comment}
            />
          </>
        )
      ) : null}
    </li>
  );
}
