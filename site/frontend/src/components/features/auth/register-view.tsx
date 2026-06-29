"use client";



import Link from "next/link";



import { YandexFormEmbed } from "@/components/forms/yandex-form-embed";

import { getYandexRegistrationFormUrl } from "@/lib/forms/yandex-forms";

import { buttonVariants } from "@/components/ui/button";

import { StateIllustration } from "@/components/feedback/state-illustration";



export function RegisterView() {

  const formUrl = getYandexRegistrationFormUrl();



  return (

    <div className="w-full max-w-2xl" data-testid="register-page">

      <div className="mb-6 text-center">

        <StateIllustration variant="empty" className="mb-4" />

        <h1

          className="mb-2 text-xl font-normal sm:text-2xl"

          style={{ fontFamily: "var(--font-accent)" }}

        >

          Заявка на доступ

        </h1>

        <p className="home-body mx-auto max-w-md text-sm text-muted-foreground">

          Заполните форму — менеджер SVA свяжется с вами, оформит доступ компании

          и откроет вход в B2B-кабинет. До одобрения доступен просмотр каталога «В

          наличии».

        </p>

      </div>

      <p className="mb-3 text-center text-xs text-muted-foreground">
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



      <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">

        <Link href="/login" className={buttonVariants({ variant: "outline" })}>

          Уже есть доступ — войти

        </Link>

        <Link href="/catalog" className="text-sm text-muted-foreground underline">

          Смотреть каталог без входа

        </Link>

      </div>

    </div>

  );

}

