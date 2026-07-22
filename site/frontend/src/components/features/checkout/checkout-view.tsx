"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { BusinessHoursNotice } from "@/components/features/checkout/business-hours-notice";
import { DeliveryDateField } from "@/components/features/checkout/delivery-date-field";
import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import { Button } from "@/components/ui/button";
import { cartItemCount, cartSubtotalRub, formatRubAmount } from "@/lib/cart/format";
import {
  cartHref,
  linesForCheckoutScope,
  type CartCheckoutScope,
} from "@/lib/cart/split";
import { syncCartAfterCheckout } from "@/lib/cart/cart-server-sync";
import {
  resolveDefaultClientId,
  type ClientWithMeta,
  type UserProfileExtended,
} from "@/lib/profile/api";
import {
  CHECKOUT_ACKNOWLEDGMENT_BODY,
  CHECKOUT_ACKNOWLEDGMENT_LABEL,
} from "@/lib/orders/checkout-acknowledgment";
import {
  checkoutFormSchema,
  DELIVERY_SLOTS,
  DELIVERY_TYPES,
  validateCheckoutDeliveryDate,
} from "@/lib/orders/checkout-schema";
import {
  minDeliveryDateIso,
  todayDeliveryDateIso,
} from "@/lib/orders/delivery-date";
import {
  orderErrorMessage,
  useClients,
  useCreateOrder,
  useMe,
  type Client,
  type Order,
  type UserProfile,
} from "@/lib/orders/api";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

function resolveDeliveryAddress(
  client: Client | undefined,
  profile: UserProfile | undefined,
): string {
  const fromClient = client?.delivery_address?.trim();
  if (fromClient) {
    return fromClient;
  }
  return profile?.default_delivery_address?.trim() ?? "";
}

function parseCheckoutScope(
  raw: string | null,
  allLines: ReturnType<typeof useCartStore.getState>["lines"],
): CartCheckoutScope | null {
  if (raw === "in_stock" || raw === "transit") {
    return raw;
  }
  const stock = allLines.some((l) => !l.isPreorder);
  const transit = allLines.some((l) => l.isPreorder);
  if (stock && !transit) {
    return "in_stock";
  }
  if (transit && !stock) {
    return "transit";
  }
  return null;
}

export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const allLines = useCartStore((s) => s.lines);
  const removeLines = useCartStore((s) => s.removeLines);
  const enrichLinesFromApi = useCartStore((s) => s.enrichLinesFromApi);

  const checkoutScope = parseCheckoutScope(
    searchParams.get("scope"),
    allLines,
  );
  const lines = useMemo(
    () =>
      checkoutScope ? linesForCheckoutScope(allLines, checkoutScope) : [],
    [allLines, checkoutScope],
  );

  const checkoutLinkIdsKey = useMemo(
    () => lines.map((l) => l.linkId).sort().join(","),
    [lines],
  );

  useEffect(() => {
    if (!checkoutLinkIdsKey) {
      return;
    }
    void enrichLinesFromApi(checkoutLinkIdsKey.split(","));
  }, [checkoutLinkIdsKey, enrichLinesFromApi]);

  const {
    data: profile,
    isError: profileError,
    error: profileErr,
    refetch: refetchProfile,
  } = useMe();
  const {
    data: clients,
    isLoading: clientsLoading,
    isError: clientsError,
    error: clientsErr,
    refetch: refetchClients,
  } = useClients();
  const createOrderMutation = useCreateOrder();

  const idempotencyKeyRef = useRef(
    typeof crypto !== "undefined" ? crypto.randomUUID() : "checkout-key",
  );

  const [clientId, setClientId] = useState("");
  const [deliveryType, setDeliveryType] = useState<"standard" | "express">(
    "standard",
  );
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlot, setDeliverySlot] = useState<
    "" | "first_half" | "second_half"
  >("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [addressTouched, setAddressTouched] = useState(false);
  const [comment, setComment] = useState("");
  const [deliveryDateError, setDeliveryDateError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [orderAcknowledged, setOrderAcknowledged] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const subtotal = useMemo(() => cartSubtotalRub(lines), [lines]);
  const itemCount = useMemo(() => cartItemCount(lines), [lines]);

  const selectedClient = useMemo(
    () => clients?.find((c) => c.id === clientId),
    [clients, clientId],
  );

  const suggestedAddress = useMemo(
    () => resolveDeliveryAddress(selectedClient, profile),
    [selectedClient, profile],
  );

  const addressFromProfile = Boolean(
    suggestedAddress && deliveryAddress.trim() === suggestedAddress,
  );

  useEffect(() => {
    if (!checkoutScope && !completedOrder) {
      router.replace("/cart");
      return;
    }
    if (lines.length === 0 && !completedOrder && checkoutScope) {
      router.replace(cartHref(checkoutScope));
    }
  }, [checkoutScope, lines.length, completedOrder, router]);

  useEffect(() => {
    if (!clients?.length || clientId) {
      return;
    }
    const defaultId = resolveDefaultClientId(
      profile as UserProfileExtended | undefined,
      clients as ClientWithMeta[],
    );
    if (defaultId) {
      setClientId(defaultId);
    }
  }, [clients, clientId, profile]);

  useEffect(() => {
    if (!deliveryDate) {
      setDeliveryDate(
        deliveryType === "express"
          ? todayDeliveryDateIso()
          : minDeliveryDateIso(),
      );
    }
  }, [deliveryDate, deliveryType]);

  useEffect(() => {
    if (deliveryType === "express") {
      setDeliveryDate(todayDeliveryDateIso());
      setDeliverySlot("");
      return;
    }
    setDeliveryDate((current) => {
      const min = minDeliveryDateIso();
      if (!current || current === todayDeliveryDateIso()) {
        return min;
      }
      return current;
    });
  }, [deliveryType]);

  useEffect(() => {
    if (addressTouched) {
      return;
    }
    const next = resolveDeliveryAddress(selectedClient, profile);
    if (next) {
      setDeliveryAddress(next);
    }
  }, [selectedClient, profile, addressTouched]);

  const setupLoadFailed = profileError || clientsError;
  const setupError = clientsError ? clientsErr : profileErr;

  if (setupLoadFailed && checkoutScope && !completedOrder) {
    return (
      <div className="px-3 py-4 pb-36 md:px-4 md:pb-8">
        <ErrorState
          {...recoveryErrorProps("checkout", setupError, () => {
            void refetchClients();
            void refetchProfile();
          })}
        />
      </div>
    );
  }

  if (completedOrder) {
    return (
      <div
        className="mx-auto max-w-lg px-3 py-8 pb-36 md:px-4 md:pb-8"
        data-testid="checkout-success"
      >
        <h1
          className="mb-2 text-2xl font-normal"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Заказ оформлен
        </h1>
        {completedOrder.id ? (
          <p
            className="mb-2 text-sm text-muted-foreground"
            data-testid="checkout-order-id"
          >
            Номер заказа:{" "}
            <span className="font-mono text-foreground">
              {completedOrder.id.slice(0, 8).toUpperCase()}
            </span>
          </p>
        ) : null}
        <p className="mb-6 text-sm text-muted-foreground">
          Статус:{" "}
          <span className="text-foreground">
            {completedOrder.status === "preorder"
              ? "Предзаказ"
              : "Отправлен менеджеру"}
          </span>
          {completedOrder.final_amount_rub != null
            ? ` · ${formatRubAmount(completedOrder.final_amount_rub)}`
            : null}
        </p>
        {completedOrder.manager_contact ? (
          <ManagerContactCard contact={completedOrder.manager_contact} />
        ) : null}
        <nav
          className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-center text-sm text-foreground"
          aria-label="Дальнейшие действия"
          data-testid="checkout-success-links"
        >
          <Link href="/orders" className="underline underline-offset-4">
            Мои заказы
          </Link>
          <Link href="/catalog" className="underline underline-offset-4">
            В каталог
          </Link>
          <Link
            href="/anketa"
            className="underline underline-offset-4"
            data-testid="checkout-survey-link"
          >
            Опрос по качеству
          </Link>
        </nav>
      </div>
    );
  }

  if (!checkoutScope || lines.length === 0) {
    return null;
  }

  const isPreorderCheckout = checkoutScope === "transit";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setDeliveryDateError(null);
    setFieldError(null);
    setFormError(null);

    if (!orderAcknowledged) {
      setFieldError("Подтвердите, что понимаете условия отправки заказа");
      return;
    }

    const dateErr = validateCheckoutDeliveryDate(deliveryDate, deliveryType);
    if (dateErr) {
      setDeliveryDateError(dateErr);
      return;
    }

    if (deliveryType === "standard" && !deliverySlot) {
      setFieldError("Выберите интервал доставки");
      return;
    }

    const parsed = checkoutFormSchema.safeParse({
      clientId,
      deliveryType,
      deliveryDate,
      ...(deliveryType === "standard"
        ? { deliverySlot }
        : {}),
      deliveryAddress,
      comment: comment.trim() || undefined,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.path[0] === "deliveryDate") {
        setDeliveryDateError(issue.message);
        return;
      }
      setFieldError(issue?.message ?? "Заполните обязательные поля");
      return;
    }

    try {
      const order = await createOrderMutation.mutateAsync({
        idempotencyKey: idempotencyKeyRef.current,
        body: {
          client_id: parsed.data.clientId,
          delivery_date: parsed.data.deliveryDate,
          delivery_type: parsed.data.deliveryType,
          delivery_address: parsed.data.deliveryAddress,
          comment: parsed.data.comment,
          ...(parsed.data.deliveryType === "standard"
            ? { delivery_slot: parsed.data.deliverySlot }
            : {}),
          items: lines.map((line) => ({
            link_id: line.linkId,
            quantity: line.quantity,
            price_rub: line.priceRub,
            is_preorder: line.isPreorder ?? false,
            ...(line.isPreorder && line.transitId
              ? { transit_id: line.transitId }
              : {}),
          })),
        },
      });
      removeLines(
        lines.map((l) => ({ linkId: l.linkId, transitId: l.transitId })),
      );
      void syncCartAfterCheckout();
      setCompletedOrder(order);
    } catch (err) {
      setFormError(orderErrorMessage(err));
    }
  }

  const submitting = createOrderMutation.isPending;
  const multipleClients = (clients?.length ?? 0) > 1;
  const noClients = !clientsLoading && (clients?.length ?? 0) === 0;
  const canSubmit =
    !submitting &&
    !clientsLoading &&
    Boolean(clientId) &&
    orderAcknowledged &&
    !noClients;

  return (
    <div className="px-3 py-4 pb-36 md:px-4 md:pb-8">
      <BusinessHoursNotice />
      <h1
        className="mb-4 text-2xl font-normal sm:text-3xl"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        {isPreorderCheckout ? "Оформление предзаказа" : "Оформление заказа"}
      </h1>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
        {isPreorderCheckout
          ? "Только позиции «В пути». Складские товары оформляются отдельным заказом из корзины."
          : "Только товары со склада. Предзаказ «в пути» оформляется отдельным заказом из корзины."}
      </p>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-6">
        <form className="space-y-5" onSubmit={handleSubmit} noValidate id="checkout-form">
          <section className="rounded-[var(--radius-lg)] border border-border p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-medium">Контрагент</h2>
              {multipleClients ? (
                <Link
                  href="/profile?tab=clients"
                  className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                  Изменить в профиле
                </Link>
              ) : null}
            </div>
            {clientsLoading ? (
              <LoadingState title="Контрагенты" context="checkout" compact />
            ) : noClients ? (
              <p className="text-sm text-muted-foreground" data-testid="checkout-no-clients">
                Нет привязанных контрагентов. Обратитесь к менеджеру для настройки
                доступа к оформлению заказов.
              </p>
            ) : multipleClients ? (
              <select
                className={inputClass}
                value={clientId}
                required
                disabled={submitting}
                aria-label="Контрагент"
                onChange={(e) => {
                  setClientId(e.target.value);
                  setAddressTouched(false);
                }}
              >
                <option value="">Выберите компанию</option>
                {clients?.map((c) => (
                  <option key={c.id} value={c.id ?? ""}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm">
                {clients?.find((c) => c.id === clientId)?.name ??
                  clients?.[0]?.name ??
                  "—"}
              </p>
            )}
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border p-4">
            <h2 className="mb-3 text-base font-medium">Доставка</h2>
            <div className="space-y-4">
              {!isPreorderCheckout ? (
                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-foreground">
                    Способ доставки *
                  </legend>
                  <div className="flex flex-col gap-2">
                    {DELIVERY_TYPES.map((type) => (
                      <label
                        key={type.value}
                        className={cn(
                          "flex cursor-pointer gap-3 rounded-xl border px-3 py-3 text-sm transition-colors",
                          deliveryType === type.value
                            ? "border-foreground text-foreground"
                            : "border-muted-foreground/60 text-muted-foreground",
                        )}
                      >
                        <input
                          type="radio"
                          name="delivery_type"
                          value={type.value}
                          checked={deliveryType === type.value}
                          disabled={submitting}
                          data-testid={`checkout-delivery-${type.value}`}
                          onChange={() => setDeliveryType(type.value)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block font-medium">{type.label}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {type.hint}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              {deliveryType === "standard" ? (
                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">Дата *</p>
                  <DeliveryDateField
                    value={deliveryDate}
                    disabled={submitting}
                    error={deliveryDateError}
                    onChange={(iso) => {
                      setDeliveryDate(iso);
                      setDeliveryDateError(null);
                    }}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-3 text-sm">
                  <p className="font-medium text-foreground">
                    Экспресс-сбор и доставка сегодня
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Ориентировочное время — 2–3 часа после подтверждения менеджером.
                    Доплата за экспресс согласуется с менеджером отдельно.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="delivery-address"
                  className="mb-1 block text-sm font-medium text-foreground"
                >
                  Адрес доставки *
                </label>
                <p className="mb-2 text-xs text-muted-foreground">
                  {addressFromProfile
                    ? "Подставлен из профиля компании — при необходимости измените"
                    : "Укажите адрес, куда привезти заказ"}
                </p>
                <textarea
                  id="delivery-address"
                  rows={2}
                  required
                  className={cn(inputClass, "min-h-[4.5rem] resize-y")}
                  disabled={submitting}
                  value={deliveryAddress}
                  onChange={(e) => {
                    setAddressTouched(true);
                    setDeliveryAddress(e.target.value);
                  }}
                  placeholder="Город, улица, дом, склад/офис"
                  aria-invalid={fieldError?.includes("адрес") ?? undefined}
                />
              </div>

              {deliveryType === "standard" ? (
                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-foreground">
                    Время доставки *
                  </legend>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    {DELIVERY_SLOTS.map((slot) => (
                      <label
                        key={slot.value}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors",
                          deliverySlot === slot.value
                            ? "border-foreground text-foreground"
                            : "border-muted-foreground/60 text-muted-foreground",
                        )}
                      >
                        <input
                          type="radio"
                          name="delivery_slot"
                          value={slot.value}
                          checked={deliverySlot === slot.value}
                          disabled={submitting}
                          data-testid={`checkout-slot-${slot.value}`}
                          onChange={() => setDeliverySlot(slot.value)}
                        />
                        {slot.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
            </div>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-border p-4">
            <label
              htmlFor="order-comment"
              className="mb-2 block text-base font-medium"
            >
              Комментарий к заказу
            </label>
            <textarea
              id="order-comment"
              rows={3}
              className={cn(inputClass, "min-h-[5rem] resize-y")}
              disabled={submitting}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Пожелания по сборке или звонку курьера (необязательно)"
            />
          </section>

          <section
            className="rounded-[var(--radius-lg)] border border-amber-500/30 bg-amber-500/5 p-4"
            data-testid="checkout-acknowledgment"
          >
            <p className="text-sm text-foreground">{CHECKOUT_ACKNOWLEDGMENT_BODY}</p>
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 rounded border-muted-foreground/60"
                checked={orderAcknowledged}
                disabled={submitting}
                data-testid="checkout-ack-checkbox"
                onChange={(e) => {
                  setOrderAcknowledged(e.target.checked);
                  if (e.target.checked && fieldError?.includes("Подтвердите")) {
                    setFieldError(null);
                  }
                }}
              />
              <span>{CHECKOUT_ACKNOWLEDGMENT_LABEL}</span>
            </label>
          </section>

          {(deliveryDateError || fieldError || formError) && (
            <p className="text-sm text-destructive" role="alert">
              {deliveryDateError ?? fieldError ?? formError}
            </p>
          )}

          <Button
            type="submit"
            className="hidden w-full md:inline-flex md:w-auto"
            disabled={!canSubmit}
            data-testid="checkout-submit"
          >
            {submitting
              ? "Отправка…"
              : isPreorderCheckout
                ? "Подтвердить предзаказ"
                : "Подтвердить заказ"}
          </Button>
        </form>

        <div
          className="fixed inset-x-0 bottom-[3.25rem] z-30 border-t border-border bg-background/95 px-3 py-3 backdrop-blur-sm md:hidden"
          data-testid="checkout-submit-bar"
        >
          <Button
            type="submit"
            form="checkout-form"
            className="w-full"
            disabled={!canSubmit}
            aria-label={
              isPreorderCheckout
                ? "Подтвердить предзаказ"
                : "Подтвердить заказ"
            }
          >
            {submitting
              ? "Отправка…"
              : isPreorderCheckout
                ? "Подтвердить предзаказ"
                : "Подтвердить заказ"}
          </Button>
        </div>

        <aside className="mt-6 rounded-[var(--radius-lg)] border border-border p-4 lg:mt-0 lg:sticky lg:top-[4.5rem]">
          <h2
            className="mb-3 text-lg font-normal"
            style={{ fontFamily: "var(--font-accent)" }}
          >
            {isPreorderCheckout ? "Состав предзаказа" : "Состав заказа"}
          </h2>
          <ul className="mb-4 max-h-64 space-y-2 overflow-y-auto text-sm">
            {lines.map((line) => (
              <li key={line.linkId} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">
                  {line.productName}
                  {line.isPreorder ? (
                    <span className="text-muted-foreground"> · в пути</span>
                  ) : null}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {line.quantity} × {formatRubAmount(line.priceRub)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">Позиций: {itemCount}</p>
          <p className="text-lg font-semibold tabular-nums">
            {formatRubAmount(subtotal)}
          </p>
          <Link
            href={checkoutScope ? cartHref(checkoutScope) : "/cart"}
            className="mt-3 inline-block text-sm text-muted-foreground underline hover:text-foreground"
          >
            Изменить корзину
          </Link>
        </aside>
      </div>
    </div>
  );
}
