"use client";

import Link from "next/link";
import { Phone } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { usePublicManagers } from "@/lib/auth/public-managers-api";
import { cn } from "@/lib/utils";

export function ForgotPasswordView() {
  const { data: managers, isLoading, isError, refetch } = usePublicManagers();

  return (
    <div className="w-full" data-testid="forgot-password">
      <h1 className="auth-page__title">Сброс пароля</h1>
      <p className="auth-page__lead">
        Пароль в B2B-кабинете не сбрасывается автоматически — так мы защищаем доступ
        к ценам и заказам вашей компании.
      </p>

      <section className="mt-6 space-y-3 rounded-xl border border-border bg-muted/20 p-4 text-left">
        <h2 className="text-sm font-medium">Если менеджер прислал ссылку</h2>
        <p className="text-sm text-muted-foreground">
          Откройте персональную ссылку из сообщения SVA — на странице будут видны
          ваши организации, после этого задайте новый пароль.
        </p>
        <Link href="/set-password" className={buttonVariants({ variant: "default" })}>
          У меня есть ссылка или код
        </Link>
      </section>

      <section className="mt-6 space-y-3 text-left">
        <h2 className="text-sm font-medium">Если ссылки нет</h2>
        <p className="text-sm text-muted-foreground">
          Свяжитесь с менеджером SVA: он подтвердит личность и пришлёт новую ссылку
          для сброса (как при первом входе).
        </p>
      </section>

      {isLoading ? (
        <LoadingState
          title="Контакты менеджеров"
          context="profile"
          compact
          className="mt-6 border-0 bg-transparent p-0"
        />
      ) : null}

      {isError ? (
        <ErrorState
          title="Не удалось загрузить контакты"
          message="Попробуйте обновить страницу или напишите на общий адрес SVA Flora."
          onRetry={() => refetch()}
          compact
          className="mt-6 text-left"
        />
      ) : null}

      {!isLoading && !isError && managers && managers.length > 0 ? (
        <ul className="auth-contact-list mt-4" aria-label="Менеджеры SVA">
          {managers.map((m) => (
            <li key={`${m.full_name}-${m.phone ?? ""}`}>
              <p className="text-sm font-medium text-foreground">{m.full_name}</p>
              {m.phone ? (
                <a
                  href={`tel:${m.phone.replace(/\s/g, "")}`}
                  className={cn(
                    "mt-1 inline-flex items-center gap-1.5 text-sm text-foreground underline",
                  )}
                >
                  <Phone className="size-3.5 shrink-0" aria-hidden />
                  {m.phone}
                </a>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Телефон уточняйте в офисе</p>
              )}
              {m.email ? (
                <a
                  href={`mailto:${m.email}`}
                  className="mt-0.5 block text-xs text-muted-foreground underline hover:text-foreground"
                >
                  {m.email}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {!isLoading && !isError && managers?.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Список менеджеров временно недоступен. Позвоните в SVA Flora Group по
          привычному каналу связи.
        </p>
      ) : null}

      <div className="mt-8">
        <Link href="/login" className="auth-link">
          Вернуться ко входу
        </Link>
      </div>
    </div>
  );
}
