import { ApiError } from "@/lib/api/client";

/** Понятные сообщения об ошибках API/сети на русском (шаг 4.6). */
export function formatUserFacingError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.recovery_hint) {
      return error.body.recovery_hint;
    }
    if (error.body.message) {
      return error.body.message;
    }
    if (error.status === 401) {
      return "Сессия истекла. Войдите снова.";
    }
    if (error.status >= 500) {
      return "Сервер временно недоступен. Попробуйте позже.";
    }
    return `Ошибка запроса (${error.status})`;
  }

  if (error instanceof TypeError) {
    return "Нет связи с сервером. Проверьте интернет и адрес сервера в настройках.";
  }

  // Не показываем сырое JS-сообщение пользователю (H1-5).
  return "Не удалось выполнить запрос. Попробуйте повторить позже.";
}
