"use client";

import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { orderChangeLabel, type OrderChangeItem } from "@/lib/orders/order-changes";
import { ORDER_CHANGES_INTRO } from "@/lib/orders/order-changes-message";
import type { ManagerContact } from "@/lib/orders/api";
import { orderStatusLabel } from "@/lib/orders/order-status";
import { cn } from "@/lib/utils";

export type OrderStatusHistoryEntry = {
  status?: string;
  old_status?: string | null;
  comment?: string | null;
  created_at?: string;
};

type OrderStatusTimelineProps = {
  entries: OrderStatusHistoryEntry[];
};

function formatWhen(iso: string | undefined): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrderStatusTimeline({ entries }: OrderStatusTimelineProps) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <div className="mt-3" data-testid="order-status-timeline">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        История статусов
      </p>
      <ol className="space-y-2 border-l border-border pl-3">
        {entries.map((entry, idx) => (
          <li key={`${entry.created_at ?? idx}-${entry.status}`} className="text-sm">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-medium">
                {orderStatusLabel(entry.status ?? "")}
              </span>
              {entry.created_at ? (
                <span className="text-xs text-muted-foreground">
                  {formatWhen(entry.created_at)}
                </span>
              ) : null}
            </div>
            {entry.comment ? (
              <p className="mt-0.5 text-muted-foreground">{entry.comment}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

type OrderRejectedBannerProps = {
  managerComment?: string | null;
  managerContact?: ManagerContact | null;
};

export function OrderRejectedBanner({
  managerComment,
  managerContact,
}: OrderRejectedBannerProps) {
  const hasComment = Boolean(managerComment?.trim());

  return (
    <div
      className="mt-3 rounded-[var(--radius-lg)] border border-destructive/30 bg-destructive/5 p-4"
      data-testid="order-rejected"
    >
      <p className="font-medium text-destructive">Заказ отклонён</p>
      {hasComment ? (
        <p className="mt-2 text-sm text-foreground">{managerComment}</p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Менеджер не оставил комментарий. Свяжитесь с отделом продаж для
          уточнения.
        </p>
      )}
      {managerContact ? (
        <div className="mt-4">
          <ManagerContactCard contact={managerContact} />
        </div>
      ) : null}
    </div>
  );
}

type OrderChangesPanelProps = {
  changes: OrderChangeItem[];
  managerComment?: string | null;
  customerComment?: string | null;
  deliveryAddress?: string | null;
};

export function OrderChangesPanel({
  changes,
  managerComment,
  customerComment,
  deliveryAddress,
}: OrderChangesPanelProps) {
  const hasManager = Boolean(managerComment?.trim());
  const hasCustomer = Boolean(customerComment?.trim());
  const hasAddress = Boolean(deliveryAddress?.trim());
  const hasChanges = changes.length > 0;

  if (!hasManager && !hasCustomer && !hasChanges && !hasAddress) {
    return null;
  }

  return (
    <div className="mt-3 pt-3 border-t border-border" data-testid="order-changes">
      {hasAddress ? (
        <p className="mb-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Адрес доставки: </span>
          {deliveryAddress}
        </p>
      ) : null}
      {hasChanges ? (
        <p
          className="mb-3 rounded-[var(--radius-lg)] border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-foreground"
          data-testid="order-changes-intro"
        >
          {ORDER_CHANGES_INTRO}
        </p>
      ) : null}
      {hasCustomer ? (
        <p className="mb-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Ваш комментарий: </span>
          {customerComment}
        </p>
      ) : null}
      {hasManager ? (
        <p className="mb-2 text-sm">
          <span className="font-medium">Комментарий менеджера: </span>
          {managerComment}
        </p>
      ) : null}
      {hasChanges ? (
        <>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Изменения по заказу
          </p>
          <ul className="space-y-2">
            {changes.map((change, idx) => (
              <li
                key={`${change.type}-${change.item_name ?? idx}`}
                className={cn(
                  "text-sm",
                  change.type === "item_canceled" && "text-destructive",
                )}
              >
                <span className="font-medium">
                  {orderChangeLabel(change.type ?? "")}
                </span>
                {change.item_name ? (
                  <span className="text-muted-foreground"> · {change.item_name}</span>
                ) : null}
                {change.old_value || change.new_value ? (
                  <span className="mt-0.5 block text-muted-foreground">
                    {change.old_value ? change.old_value : "—"}
                    {" → "}
                    {change.new_value ? change.new_value : "—"}
                  </span>
                ) : null}
                {change.reason ? (
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {change.reason}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
