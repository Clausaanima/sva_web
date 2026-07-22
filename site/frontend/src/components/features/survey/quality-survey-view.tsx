"use client";

import Link from "next/link";

import { YandexFormEmbed } from "@/components/forms/yandex-form-embed";
import { StateIllustration } from "@/components/feedback/state-illustration";
import { getYandexQualitySurveyFormUrl } from "@/lib/forms/yandex-forms";

type QualitySurveyViewProps = {
  embedded?: boolean;
};

export function QualitySurveyView({ embedded = false }: QualitySurveyViewProps) {
  const formUrl = getYandexQualitySurveyFormUrl();

  return (
    <div
      className={embedded ? "w-full" : "mx-auto w-full max-w-2xl px-3 py-4 md:px-4"}
      data-testid="quality-survey-page"
    >
      <div className={embedded ? "mb-4" : "mb-6 text-center"}>
        {!embedded ? (
          <StateIllustration variant="empty" className="mb-4" />
        ) : null}
        <h1
          className={
            embedded
              ? "mb-1 text-lg font-medium"
              : "mb-2 text-xl font-normal sm:text-2xl"
          }
          style={embedded ? undefined : { fontFamily: "var(--font-accent)" }}
        >
          Опрос по качеству и ассортименту
        </h1>
        <p className="home-body text-sm text-muted-foreground">
          Расскажите, чего не хватило в поставке, какой цветок хотите видеть в каталоге и
          что улучшить в сервисе SVA. Ответы помогают закупкам и менеджерам — форма
          анонимна, если вы не укажете компанию.
        </p>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        Отправляя ответы, вы соглашаетесь с{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          политикой персональных данных
        </Link>
        .
      </p>

      <YandexFormEmbed
        embedUrl={formUrl}
        iframeTitle="Опрос SVA Flora по качеству и ассортименту"
        testId="quality-survey-form"
        emptyMessage={
          <>
            Форма опроса настраивается. Пока напишите менеджеру через раздел{" "}
            <Link href="/faq" className="underline hover:text-foreground">
              Помощь
            </Link>{" "}
            или вкладку «Менеджер» в кабинете.
          </>
        }
      />

      {!embedded ? (
        <nav
          className="mt-6 flex justify-center gap-6 text-center text-sm text-foreground"
          aria-label="Дальнейшие действия"
        >
          <Link href="/catalog" className="underline-offset-4 hover:underline">
            В каталог
          </Link>
          <Link href="/profile" className="underline-offset-4 hover:underline">
            В кабинет
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
