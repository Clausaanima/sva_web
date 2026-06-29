"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { DeliveryDateField } from "@/components/features/checkout/delivery-date-field";
import { ManagerContactCard } from "@/components/features/checkout/manager-contact-card";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { recoveryErrorProps } from "@/lib/feedback/query-recovery";
import { Button, buttonVariants } from "@/components/ui/button";
import { cartItemCount, cartSubtotalRub, formatRubAmount } from "@/lib/cart/format";
import {
  cartHref,
  linesForCheckoutScope,
  type CartCheckoutScope,
} from "@/lib/cart/split";
import {
  resolveDefaultClientId,
  type ClientWithMeta,
  type UserProfileExtended,
} from "@/lib/profile/api";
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

  const checkoutScope = parseCheckoutScope(
    searchParams.get("scope"),
    allLines,
  );
  const lines = useMemo(
    () =>
      checkoutScope ? linesForCheckoutScope(allLines, checkoutScope) : [],
    [allLines, checkoutScope],
  );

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
      <div className="px-3 py-4 pb-8 md:px-4">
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
        className="mx-auto max-w-lg px-3 py-8 md:px-4"
        data-testid="checkout-success"
      >
        <h1
          className="mb-2 text-2xl font-normal"
          style={{ fontFamily: "var(--font-accent)" }}
        >
          Заказ оформлен
        </h1>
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
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/orders" className={buttonVariants()}>
            Мои заказы
          </Link>
          <Link href="/catalog" className={buttonVariants({ variant: "outline" })}>
            В каталог
          </Link>
          <Link
            href="/anketa"
            className={buttonVariants({ variant: "ghost" })}
            data-testid="checkout-survey-link"
          >
            Опрос по качеству
          </Link>
        </div>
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
          })),
        },
      });
      removeLines(lines.map((l) => l.linkId));
      setCompletedOrder(order);
    } catch (err) {
      setFormError(orderErrorMessage(err));
    }
  }

  const submitting = createOrderMutation.isPending;
  const multipleClients = (clients?.length ?? 0) > 1;

  return (
    <div className="px-3 py-4 pb-8 md:px-4">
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
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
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

          {(deliveryDateError || fieldError || formError) && (
            <p className="text-sm text-destructive" role="alert">
              {deliveryDateError ?? fieldError ?? formError}
            </p>
          )}

          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={submitting || clientsLoading}
            data-testid="checkout-submit"
          >
            {submitting
              ? "Отправка…"
              : isPreorderCheckout
                ? "Подтвердить предзаказ"
                : "Подтвердить заказ"}
          </Button>
        </form>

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
