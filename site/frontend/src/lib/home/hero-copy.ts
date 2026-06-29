import type { Client } from "@/lib/orders/api";

/** Приветствие по времени суток (Москва). */
export function getTimeGreeting(date = new Date()): string {
  let hour = date.getHours();
  try {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      hour: "numeric",
      hour12: false,
    }).formatToParts(date);
    const h = parts.find((p) => p.type === "hour")?.value;
    if (h) hour = Number(h);
  } catch {
    /* local fallback */
  }
  if (hour >= 5 && hour < 12) return "Доброе утро";
  if (hour >= 12 && hour < 18) return "Добрый день";
  if (hour >= 18 && hour < 23) return "Добрый вечер";
  return "Доброй ночи";
}

export function resolveDefaultClientName(
  clients: Client[] | undefined,
  defaultClientId?: string | null,
): string | null {
  if (!clients?.length) return null;
  if (defaultClientId) {
    const match = clients.find((c) => c.id === defaultClientId);
    if (match?.name?.trim()) return match.name.trim();
  }
  const first = clients[0]?.name?.trim();
  return first || null;
}

export type HeroCopy = {
  greetingLine: string | null;
  title: string;
  titleAccent: string;
  intro: string;
};

export function buildGuestHeroCopy(): HeroCopy {
  return {
    greetingLine: null,
    title: "Оптовые закупки цветов",
    titleAccent: "с персональным сопровождением",
    intro:
      "Кабинет под вашу компанию: остатки в реальном времени, предзаказ «в пути» и менеджер, который знает ваши задачи.",
  };
}

export function buildLoggedInHeroCopy(
  firstName: string | undefined,
  companyName: string | null,
): HeroCopy {
  const timeGreeting = getTimeGreeting();
  const greetingLine = firstName
    ? `${timeGreeting}, ${firstName}`
    : timeGreeting;

  const intro = companyName
    ? `Работаем с «${companyName}» — остатки, предзаказ и история заказов в одном окне.`
    : firstName
      ? `${firstName}, ваш кабинет настроен под оптовые закупки — склад, «в пути» и менеджер в одном месте.`
      : "Ваш кабинет настроен под оптовые закупки — склад, «в пути» и менеджер в одном месте.";

  return {
    greetingLine,
    title: "Закупки под ваш ритм",
    titleAccent: "склад · в пути · менеджер",
    intro,
  };
}
