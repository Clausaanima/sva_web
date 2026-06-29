/** Статичные подписи и цвета свотчей; списки категорий/стран — из API. */

export const CATALOG_TAGS = [
  { key: "hit" as const, label: "Популярное" },
  { key: "new" as const, label: "Новинка" },
] as const;

const COLOR_HEX: Record<string, { hex: string; light?: boolean }> = {
  Белые: { hex: "#ffffff", light: true },
  Розовые: { hex: "#ffdbe7", light: true },
  Красные: { hex: "#ff2c2c" },
  Желтые: { hex: "#ffe168", light: true },
  Сиреневые: { hex: "#c8a2c8" },
  Оранжевые: { hex: "#ff9a3c" },
  Смешанные: { hex: "#9ca3af" },
};

const FALLBACK_HEX = { hex: "#d4d4d4", light: true };

export function colorSwatchStyle(name: string): { hex: string; light?: boolean } {
  return COLOR_HEX[name] ?? FALLBACK_HEX;
}
