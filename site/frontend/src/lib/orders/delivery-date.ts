/** Локальная дата без сдвига часового пояса (YYYY-MM-DD). */

export function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return null;
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

export function startOfTodayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function minDeliveryDateIso(): string {
  const t = startOfTodayLocal();
  t.setDate(t.getDate() + 1);
  return toIsoDateLocal(t);
}

export function todayDeliveryDateIso(): string {
  return toIsoDateLocal(startOfTodayLocal());
}

export type DeliveryDatePreset = {
  iso: string;
  chipLabel: string;
  weekday: string;
  fullLabel: string;
};

const WEEKDAY_FORMAT = new Intl.DateTimeFormat("ru-RU", { weekday: "long" });
const FULL_FORMAT = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function formatDeliveryDateFull(iso: string): string | null {
  const date = parseIsoDateLocal(iso);
  if (!date) {
    return null;
  }
  const formatted = FULL_FORMAT.format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Быстрый выбор: завтра и ещё 4 ближайших дня. */
export function buildDeliveryDatePresets(count = 5): DeliveryDatePreset[] {
  const presets: DeliveryDatePreset[] = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const d = startOfTodayLocal();
    d.setDate(d.getDate() + offset);
    const iso = toIsoDateLocal(d);
    const weekday = WEEKDAY_FORMAT.format(d);
    let chipLabel = `+${offset} дн.`;
    if (offset === 1) {
      chipLabel = "Завтра";
    } else if (offset === 2) {
      chipLabel = "Послезавтра";
    }
    presets.push({
      iso,
      chipLabel,
      weekday,
      fullLabel: formatDeliveryDateFull(iso) ?? iso,
    });
  }
  return presets;
}

export type DeliveryDateValidation =
  | { ok: true }
  | { ok: false; message: string; field?: "deliveryDate" };

export function validateDeliveryDateIso(
  iso: string,
  options?: { allowToday?: boolean },
): DeliveryDateValidation {
  if (!iso.trim()) {
    return { ok: false, message: "Выберите дату доставки", field: "deliveryDate" };
  }
  const selected = parseIsoDateLocal(iso);
  if (!selected) {
    return { ok: false, message: "Некорректная дата", field: "deliveryDate" };
  }
  const today = startOfTodayLocal();
  if (selected.getTime() === today.getTime() && !options?.allowToday) {
    return {
      ok: false,
      message: "Доставка с завтрашнего дня — сегодня выбрать нельзя.",
      field: "deliveryDate",
    };
  }
  if (selected.getTime() < today.getTime()) {
    return {
      ok: false,
      message: "Нельзя выбрать дату в прошлом.",
      field: "deliveryDate",
    };
  }
  return { ok: true };
}

export function validateExpressDeliveryDateIso(iso: string): DeliveryDateValidation {
  if (!iso.trim()) {
    return { ok: false, message: "Выберите дату доставки", field: "deliveryDate" };
  }
  const selected = parseIsoDateLocal(iso);
  if (!selected) {
    return { ok: false, message: "Некорректная дата", field: "deliveryDate" };
  }
  const today = startOfTodayLocal();
  if (selected.getTime() !== today.getTime()) {
    return {
      ok: false,
      message: "Экспресс-доставка доступна только на сегодня.",
      field: "deliveryDate",
    };
  }
  return { ok: true };
}
