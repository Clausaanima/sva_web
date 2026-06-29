"use client";

import Link from "next/link";
import { Phone } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { StateIllustration } from "@/components/feedback/state-illustration";
import { buttonVariants } from "@/components/ui/button";
import { usePublicManagers } from "@/lib/auth/public-managers-api";
import { cn } from "@/lib/utils";

export function ForgotPasswordView() {
  const { data: managers, isLoading, isError, refetch } = usePublicManagers();

  return (
    <div className="w-full max-w-md text-center" data-testid="forgot-password">
      <StateIllustration variant="empty" className="mb-5" />
      <h1
        className="mb-2 text-xl font-normal"
        style={{ fontFamily: "var(--font-accent)" }}
      >
        Сброс пароля
      </h1>
      <p className="home-body text-sm leading-relaxed text-muted-foreground">
        Пароль в B2B-кабинете не сбрасывается автоматически — так мы защищаем доступ
        к ценам и заказам вашей компании. Свяжитесь с менеджером SVA: он подтвердит
        личность и выдаст новые данные для входа.
      </p>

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
        <ul
          className="sva-state-panel mt-6 space-y-3 px-4 py-4 text-left"
          aria-label="Менеджеры SVA"
        >
          {managers.map((m) => (
            <li
              key={`${m.full_name}-${m.phone ?? ""}`}
              className="rounded-[var(--radius-md)] border border-border bg-background px-3 py-2.5"
            >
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

      <div className="mt-8 flex flex-col gap-2">
        <Link href="/login" className={buttonVariants({ variant: "outline" })}>
          Вернуться ко входу
        </Link>
        <Link
          href="/register"
          className="text-sm text-muted-foreground underline hover:text-foreground"
        >
          Ещё не клиент? Заявка на регистрацию
        </Link>
      </div>
    </div>
  );
}
