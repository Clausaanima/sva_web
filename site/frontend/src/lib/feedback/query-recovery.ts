import type { StateIllustrationVariant } from "@/components/feedback/state-illustration";
import { catalogErrorMessage } from "@/lib/catalog/queries";
import { orderErrorMessage } from "@/lib/orders/api";
import { formatUserFacingError } from "@/lib/auth";

export type RecoveryScreen = "catalog" | "checkout" | "orders";

type RecoveryCopy = {
  title: string;
  hint: string;
  illustration: StateIllustrationVariant;
  retryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export const RECOVERY_COPY: Record<RecoveryScreen, RecoveryCopy> = {
  catalog: {
    title: "Каталог временно недоступен",
    hint: "Проверьте интернет и повторите загрузку. Фильтры и поиск сохранятся в адресе страницы.",
    illustration: "offline",
    retryLabel: "Обновить каталог",
    secondaryHref: "/",
    secondaryLabel: "На главную",
  },
  checkout: {
    title: "Не удалось подготовить оформление",
    hint: "Данные компании или доставки не загрузились. Корзина сохранена — повторите без потери позиций.",
    illustration: "offline",
    retryLabel: "Повторить загрузку",
    secondaryHref: "/cart",
    secondaryLabel: "Вернуться в корзину",
  },
  orders: {
    title: "История заказов не загрузилась",
    hint: "Заказы на сервере сохранены — обычно достаточно повторить загрузку списка.",
    illustration: "offline",
    retryLabel: "Обновить список",
    secondaryHref: "/catalog",
    secondaryLabel: "В каталог",
  },
};

export function recoveryErrorMessage(
  error: unknown,
  screen: RecoveryScreen,
): string {
  const copy = RECOVERY_COPY[screen];
  const detail =
    screen === "catalog"
      ? catalogErrorMessage(error)
      : screen === "checkout" || screen === "orders"
        ? orderErrorMessage(error) || formatUserFacingError(error)
        : formatUserFacingError(error);
  return `${detail} ${copy.hint}`;
}

export function recoveryErrorProps(
  screen: RecoveryScreen,
  error: unknown,
  onRetry: () => void,
) {
  const copy = RECOVERY_COPY[screen];
  return {
    title: copy.title,
    message: recoveryErrorMessage(error, screen),
    illustration: copy.illustration,
    onRetry,
    retryLabel: copy.retryLabel,
    secondaryHref: copy.secondaryHref,
    secondaryLabel: copy.secondaryLabel,
  };
}
