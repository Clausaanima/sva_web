/** URL встраивания Яндекс.Форм (iframe). Значения — только из env, без хардкода. */

function readEnv(...keys: string[]): string | null {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) {
      return value;
    }
  }
  return null;
}

/** Заявка на доступ в B2B-кабинет (`/register`). */
export function getYandexRegistrationFormUrl(): string | null {
  return readEnv(
    "NEXT_PUBLIC_YANDEX_REGISTRATION_FORM_URL",
    "NEXT_PUBLIC_YANDEX_FORM_URL",
  );
}

/** Опрос по качеству, ассортименту и пожеланиям (`/anketa`). */
export function getYandexQualitySurveyFormUrl(): string | null {
  return readEnv("NEXT_PUBLIC_YANDEX_QUALITY_SURVEY_FORM_URL");
}

/** Ссылка на форму в новой вкладке (без `/embed/`). */
export function yandexFormStandaloneUrl(embedUrl: string): string {
  return embedUrl.replace("/embed/", "/").split("?")[0];
}
