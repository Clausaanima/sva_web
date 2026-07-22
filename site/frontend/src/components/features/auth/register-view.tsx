"use client";

import Link from "next/link";

import { YandexFormEmbed } from "@/components/forms/yandex-form-embed";
import { getYandexRegistrationFormUrl } from "@/lib/forms/yandex-forms";
import { buttonVariants } from "@/components/ui/button";

export function RegisterView() {
  const formUrl = getYandexRegistrationFormUrl();

  return (
    <div className="w-full" data-testid="register-page">
      <h1 className="auth-page__title">Заявка на доступ</h1>
      <p className="auth-page__lead">
        Заполните форму — менеджер SVA свяжется с вами, оформит доступ компании и
        откроет вход в B2B-кабинет. До одобрения доступен просмотр каталога «В
        наличии».
      </p>

      <p className="mb-4 text-xs text-muted-foreground">
        Отправляя форму, вы соглашаетесь с{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          политикой персональных данных
        </Link>{" "}
        и{" "}
        <Link href="/terms" className="underline hover:text-foreground">
          пользовательским соглашением
        </Link>
        .
      </p>

      <YandexFormEmbed
        embedUrl={formUrl}
        iframeTitle="Заявка на регистрацию SVA Flora"
        testId="register-form"
        variant="flat"
        emptyMessage={
          <>
            Форма заявки настраивается. Пока свяжитесь с менеджером через раздел{" "}
            <Link href="/forgot-password" className="underline hover:text-foreground">
              восстановления доступа
            </Link>{" "}
            — там указаны все контакты.
          </>
        }
      />

      <div className="mt-6 flex justify-center">
        <Link href="/login" className={buttonVariants({ variant: "default", size: "lg" })}>
          Уже есть доступ — войти
        </Link>
      </div>
    </div>
  );
}
