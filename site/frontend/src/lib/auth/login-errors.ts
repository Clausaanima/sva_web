import { ApiError } from "@/lib/api/client";

import { formatUserFacingError } from "./messages";

/** Сообщения входа без утечки деталей (5.1, security). */
export function mapLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.subcode === "USER_NOT_APPROVED") {
      return "Доступ к платформе пока недоступен. Дождитесь подтверждения менеджером.";
    }
    if (error.status === 403 && error.body.error_code === "FORBIDDEN") {
      return "Запрос отклонён. Обновите страницу и попробуйте снова.";
    }
    if (error.body.subcode === "PASSWORD_NOT_SET") {
      return "Используйте «Первый вход» и код доступа от менеджера.";
    }
    if (
      error.status === 401 ||
      error.body.subcode === "INVALID_CREDENTIALS" ||
      error.body.error_code === "AUTH_ERROR"
    ) {
      return "Неверное имя для входа или пароль.";
    }
    if (error.body.recovery_hint) {
      return error.body.recovery_hint;
    }
  }
  return formatUserFacingError(error);
}
