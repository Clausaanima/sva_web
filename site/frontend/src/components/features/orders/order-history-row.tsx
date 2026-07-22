"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import {
  OrderChangesPanel,
  OrderRejectedBanner,
  OrderStatusTimeline,
} from "@/components/features/orders/order-detail-panels";
import { OrderLinesPanel } from "@/components/features/orders/order-lines-panel";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import { formatRubAmount } from "@/lib/cart/format";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import { useOrderDetail, type Order } from "@/lib/orders/api";
import {
  applyCanceledFromChanges,
  buildOrderLinesForDisplay,
} from "@/lib/orders/order-lines-diff";
import { acknowledgeOrderChanges } from "@/lib/orders/order-changes-ack";
import {
  orderStatusLabel,
  orderStatusTone,
  orderTypeLabel,
} from "@/lib/orders/order-status";
import { cn } from "@/lib/utils";

const toneClass: Record<string, string> = {
  default: "bg-muted text-foreground",
  success: "bg-foreground/10 text-foreground",
  warning: "bg-amber-500/15 text-amber-800",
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
  const { data: detail, isLoading, isError, error, refetch } = useOrderDetail(
    expanded ? order.id : undefined,
  );

  useEffect(() => {
    if (!order.id) {
      return;
    }
    if (window.location.hash === `#order-${order.id}`) {
      setExpanded(true);
      const node = document.getElementById(`order-${order.id}`);
      node?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [order.id]);

  useEffect(() => {
    if (!expanded || !detail?.changes?.length || !order.id) {
      return;
    }
    acknowledgeOrderChanges(order.id);
  }, [expanded, detail?.changes, order.id]);

  const tone = orderStatusTone(order.status ?? "");
  const isRejected = order.status === "rejected";
  const lines = detail
    ? applyCanceledFromChanges(
        buildOrderLinesForDisplay(detail.items ?? [], detail.items_snapshot ?? []),
        detail.changes ?? [],
      )
    : [];
  const managerComment =
    detail?.manager_comment?.trim() ||
    detail?.status_history
      ?.find((entry) => entry.status === "rejected")
      ?.comment?.trim() ||
    null;

  return (
    <li
      id={order.id ? `order-${order.id}` : undefined}
      className="py-4 first:pt-0 scroll-mt-24"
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
            {...recoveryErrorProps("orders", error, () => {
              void refetch();
            })}
            title="Состав не загрузился"
            compact
            className="mt-2"
            data-testid="order-detail-error"
          />
        ) : (
          <>
            {isRejected ? (
              <OrderRejectedBanner
                managerComment={managerComment}
                managerContact={detail?.manager_contact ?? order.manager_contact}
              />
            ) : null}
            <OrderLinesPanel lines={lines} />
            <OrderStatusTimeline entries={detail?.status_history ?? []} />
            <OrderChangesPanel
              changes={detail?.changes ?? []}
              managerComment={isRejected ? null : managerComment}
              customerComment={detail?.comment}
              deliveryAddress={detail?.delivery_address}
            />
          </>
        )
      ) : null}
    </li>
  );
}
