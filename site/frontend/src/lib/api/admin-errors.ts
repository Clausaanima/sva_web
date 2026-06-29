import { ApiError } from "./client";

export function formatAdminError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.status === 401) {
      return "Сессия истекла. Выйдите и войдите снова под учёткой staff.";
    }
    if (err.body.subcode === "CLIENT_ALREADY_LINKED") {
      return err.message ?? fallback;
    }
    if (err.body.subcode === "USERNAME_TAKEN") {
      return "Такой логин или email уже занят.";
    }
    if (err.message) return err.message;
  }
  return fallback;
}
