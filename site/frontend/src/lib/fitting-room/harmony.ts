import type { FittingRoomItem } from "./types";

const WARM_HINTS = [
  "красн",
  "розов",
  "персик",
  "корал",
  "оранж",
  "жёлт",
  "желт",
  "слив",
  "бордов",
];

const COOL_HINTS = [
  "бел",
  "крем",
  "сирен",
  "фиолет",
  "син",
  "голуб",
  "зелен",
  "зелён",
  "мят",
];

function toneOf(color: string): "warm" | "cool" | "neutral" {
  const c = color.toLowerCase();
  if (WARM_HINTS.some((h) => c.includes(h))) return "warm";
  if (COOL_HINTS.some((h) => c.includes(h))) return "cool";
  return "neutral";
}

export type HarmonyNote = {
  level: "ok" | "warn" | "info";
  text: string;
};

export function buildHarmonyNotes(items: FittingRoomItem[]): HarmonyNote[] {
  if (items.length === 0) {
    return [
      {
        level: "info",
        text: "Добавьте 2–5 позиций из каталога или корзины, чтобы сравнить сочетание.",
      },
    ];
  }

  const notes: HarmonyNote[] = [];
  const colors = [
    ...new Set(
      items.map((i) => i.colorName?.trim()).filter((c): c is string => Boolean(c)),
    ),
  ];

  if (colors.length === 1) {
    notes.push({
      level: "ok",
      text: `Монохромная гамма («${colors[0]}») — спокойное, цельное сочетание.`,
    });
  } else if (colors.length >= 4) {
    notes.push({
      level: "warn",
      text: `${colors.length} разных гамм — проверьте баланс; часто достаточно 2–3 оттенков.`,
    });
  } else {
    notes.push({
      level: "info",
      text: `Гаммы: ${colors.join(", ")}. Сверьте оттенок на столе с образцом у менеджера.`,
    });
  }

  const tones = new Set(colors.map(toneOf));
  if (tones.has("warm") && tones.has("cool")) {
    notes.push({
      level: "info",
      text: "Тёплые и холодные оттенки рядом — убедитесь, что контраст задуман, а не случаен.",
    });
  }

  const growths = items
    .map((i) => i.growthCm)
    .filter((g): g is number => typeof g === "number" && g > 0);
  if (growths.length >= 2) {
    const min = Math.min(...growths);
    const max = Math.max(...growths);
    if (max - min >= 25) {
      notes.push({
        level: "warn",
        text: `Разброс ростовки ${min}–${max} см — на столе масштаб условный, уточните высоту в заказе.`,
      });
    }
  }

  notes.push({
    level: "info",
    text: "Фактура и «живость» лепестка по фото — ориентир; финал — по свежей поставке.",
  });

  return notes;
}

export function defaultScaleFromGrowth(growthCm?: number | null): number {
  if (!growthCm || growthCm <= 0) return 1;
  const base = growthCm / 60;
  return Math.min(1.35, Math.max(0.75, base));
}
