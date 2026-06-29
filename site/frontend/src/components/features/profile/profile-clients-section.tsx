"use client";

import Link from "next/link";
import { useState } from "react";

import { LoadingState } from "@/components/feedback/loading-state";
import { Button } from "@/components/ui/button";
import {
  profileErrorMessage,
  useSetDefaultClient,
  type ClientWithMeta,
} from "@/lib/profile/api";
import { cn } from "@/lib/utils";

type ProfileClientsSectionProps = {
  clients: ClientWithMeta[] | undefined;
  isLoading: boolean;
};

export function ProfileClientsSection({
  clients,
  isLoading,
}: ProfileClientsSectionProps) {
  const setDefault = useSetDefaultClient();
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <LoadingState title="Контрагенты" context="profile" compact />;
  }

  if (!clients?.length) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="profile-clients-empty">
        Нет привязанных контрагентов. Обратитесь к менеджеру.
      </p>
    );
  }

  return (
    <section className="space-y-3" data-testid="profile-clients">
      <div>
        <h2 className="text-lg font-medium">Контрагенты</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          На кого оформляется заказ, выбирается при оформлении. Здесь задаётся{" "}
          <strong className="font-medium text-foreground">контрагент по умолчанию</strong>{" "}
          — он подставится в форму оформления.
        </p>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {clients.map((client) => {
          const isDefault = Boolean(client.is_default);
          return (
            <li
              key={client.id}
              className={cn(
                "rounded-[var(--radius-lg)] border p-4 transition-colors",
                isDefault
                  ? "border-[var(--accent-green)]/50 bg-surface"
                  : "border-border bg-background",
              )}
              data-testid="profile-client-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{client.name}</p>
                  {client.client_type ? (
                    <p className="text-xs text-muted-foreground">
                      {client.client_type}
                      {client.inn ? ` · ИНН ${client.inn}` : null}
                    </p>
                  ) : null}
                </div>
                {isDefault ? (
                  <span className="rounded-full bg-[var(--accent-green)]/15 px-2 py-0.5 text-xs font-medium text-[var(--accent-green)]">
                    По умолчанию
                  </span>
                ) : null}
              </div>
              {client.delivery_address ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Адрес доставки: {client.delivery_address}
                </p>
              ) : null}
              {!isDefault && client.id ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  disabled={setDefault.isPending}
                  data-testid="profile-set-default-client"
                  onClick={() => {
                    setError(null);
                    setDefault.mutate(client.id!, {
                      onError: (err) => setError(profileErrorMessage(err)),
                    });
                  }}
                >
                  Сделать основным для заказов
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>

      {clients.length > 1 ? (
        <p className="text-xs text-muted-foreground">
          При оформлении можно выбрать другого контрагента вручную — см.{" "}
          <Link href="/checkout?scope=in_stock" className="underline hover:text-foreground">
            оформление заказа
          </Link>
          .
        </p>
      ) : null}
    </section>
  );
}
