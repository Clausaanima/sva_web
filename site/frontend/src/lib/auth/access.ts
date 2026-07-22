import { safeReturnPath } from "@/lib/auth/safe-return-path";

/** Маршруты, доступные без входа (согласовано с middleware). */
export const GUEST_PUBLIC_PATH_PREFIXES = [
  "/",
  "/catalog",
  "/faq",
  "/anketa",
  "/privacy",
  "/cookie",
  "/terms",
  "/offer",
  "/rekvizity",
  "/login",
  "/register",
  "/forgot-password",
  "/welcome",
  "/set-password",
  "/auth-required",
  "/maintenance",
] as const;

/** Только для авторизованных (middleware). */
export const SESSION_REQUIRED_PREFIXES = [
  "/transit",
  "/cart",
  "/checkout",
  "/orders",
  "/profile",
] as const;

export type AuthGateReason =
  | "default"
  | "cart"
  | "transit"
  | "profile"
  | "orders"
  | "checkout";

export type AuthGateCopy = {
  title: string;
  description: string;
};

export const AUTH_GATE_COPY: Record<AuthGateReason, AuthGateCopy> = {
  default: {
    title: "Нужен доступ в кабинет",
    description:
      "Просмотр каталога и карточек товара доступен без входа. Чтобы оформлять заказы, смотреть «В пути» и работать с корзиной — войдите или оставьте заявку на регистрацию.",
  },
  cart: {
    title: "Корзина — для клиентов SVA",
    description:
      "Добавление в корзину и оформление заказа доступны после входа. Каталог «В наличии» можно смотреть без регистрации.",
  },
  transit: {
    title: "Раздел «В пути» — для клиентов SVA",
    description:
      "Предзаказ и каталог в пути открываются после одобрения учётной записи. Складской каталог доступен гостям.",
  },
  profile: {
    title: "Личный кабинет",
    description: "Кабинет, контрагенты и статистика закупок — после входа в B2B-кабинет.",
  },
  orders: {
    title: "История заказов",
    description: "Заказы и статусы отгрузки видны после входа под вашей компанией.",
  },
  checkout: {
    title: "Оформление заказа",
    description: "Отправка заказа менеджеру доступна авторизованным оптовым клиентам.",
  },
};

export function authRequiredUrl(from: string, reason: AuthGateReason = "default"): string {
  const params = new URLSearchParams();
  const safeFrom = safeReturnPath(from, "");
  if (safeFrom) {
    params.set("from", safeFrom);
  }
  if (reason !== "default") {
    params.set("reason", reason);
  }
  const q = params.toString();
  return q ? `/auth-required?${q}` : "/auth-required";
}

export function loginUrl(from?: string): string {
  const safeFrom = safeReturnPath(from, "");
  if (!safeFrom) {
    return "/login";
  }
  return `/login?from=${encodeURIComponent(safeFrom)}`;
}

export function parseAuthGateReason(value: string | null): AuthGateReason {
  if (
    value === "cart" ||
    value === "transit" ||
    value === "profile" ||
    value === "orders" ||
    value === "checkout"
  ) {
    return value;
  }
  return "default";
}

export function isSessionRequiredPath(pathname: string): boolean {
  return SESSION_REQUIRED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
