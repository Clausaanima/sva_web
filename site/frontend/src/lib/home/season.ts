import type { LucideIcon } from "lucide-react";
import {
  Flower2,
  Heart,
  Leaf,
  Snowflake,
  Sun,
  TreeDeciduous,
} from "lucide-react";

export type SeasonKey =
  | "newyear"
  | "march8"
  | "spring"
  | "summer"
  | "autumn"
  | "winter";

export type SeasonalContext = {
  key: SeasonKey;
  greeting: string;
  subtitle: string;
  icon: LucideIcon;
  /** CSS modifier for banner */
  tone: "green" | "magenta" | "pink" | "frost";
};

function moscowMonth(date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      month: "numeric",
    }).formatToParts(date);
    const m = parts.find((p) => p.type === "month")?.value;
    return m ? Number(m) : date.getMonth() + 1;
  } catch {
    return date.getMonth() + 1;
  }
}

function moscowDay(date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      day: "numeric",
    }).formatToParts(date);
    const d = parts.find((p) => p.type === "day")?.value;
    return d ? Number(d) : date.getDate();
  } catch {
    return date.getDate();
  }
}

/** Приветственный баннер под сезон и ключевые даты (Москва). */
export function getSeasonalContext(date = new Date()): SeasonalContext {
  const month = moscowMonth(date);
  const day = moscowDay(date);

  if (month === 3 && day >= 6 && day <= 10) {
    return {
      key: "march8",
      greeting: "С 8 Марта — сезон вдохновения и ярких букетов",
      subtitle:
        "Подготовьте витрины и проекты заранее: актуальные позиции в каталоге и поддержка менеджера.",
      icon: Heart,
      tone: "pink",
    };
  }

  if (month === 12 || month === 1) {
    return {
      key: "newyear",
      greeting: "С наступающим праздником и сильными продажами",
      subtitle:
        "Планируйте праздничные закупки заранее — склад и предзаказ в одном кабинете.",
      icon: Snowflake,
      tone: "frost",
    };
  }

  if (month >= 2 && month <= 5) {
    return {
      key: "spring",
      greeting: "Весенний сезон уже в каталоге",
      subtitle:
        "Свежие поставки, стабильное качество и быстрый заказ для ваших клиентов.",
      icon: Flower2,
      tone: "green",
    };
  }

  if (month >= 6 && month <= 8) {
    return {
      key: "summer",
      greeting: "Лето — пик спроса, мы рядом каждый день",
      subtitle:
        "Остатки в реальном времени, «в пути» для проектов и менеджер на связи.",
      icon: Sun,
      tone: "green",
    };
  }

  if (month >= 9 && month <= 11) {
    return {
      key: "autumn",
      greeting: "Осенняя коллекция для стабильных закупок",
      subtitle:
        "Тёплые оттенки и надёжные поставки — оформляйте заказы без лишних согласований.",
      icon: TreeDeciduous,
      tone: "magenta",
    };
  }

  return {
    key: "winter",
    greeting: "Зимний сезон: свежесть и предсказуемость поставок",
    subtitle: "Контроль остатков и предзаказ — ваш рабочий ритм без сюрпризов.",
    icon: Leaf,
    tone: "frost",
  };
}
