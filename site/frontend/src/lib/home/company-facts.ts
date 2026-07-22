/**
 * Утверждённые корпоративные показатели SVA Flora Group.
 * Обновляйте по внутренним отчётам / финансов / CRM (не из демо-каталога).
 */
import { SVA_SUPPLY_GEOGRAPHY_SHORT } from "@/lib/home/constants";

export const SVA_COMPANY_VERIFIED = {
  /** Годовой оборот группы, млрд ₽ */
  turnoverBillions: 1.2,
  turnoverYearLabel: "2024",
  /** Партнёры-поставщики: плантации, аукционы, РФ */
  supplyPartners: 85,
  /** B2B-клиентов (студии, сети, оптовики) */
  b2bClients: 1100,
  /** Опыт команды на рынке цветов, лет */
  expertiseYears: 20,
} as const;

export type CompanyFactCard = {
  id: string;
  value: string;
  label: string;
  detail: string;
  /** live = из API каталога */
  source: "verified" | "catalog";
};

export function formatFactPlus(value: number): string {
  return `${new Intl.NumberFormat("ru-RU").format(value)}+`;
}

export function formatBillionsRub(billions: number): string {
  const text = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: billions % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(billions);
  return `${text}+`;
}

export function buildVerifiedFactCards(): CompanyFactCard[] {
  const v = SVA_COMPANY_VERIFIED;
  return [
    {
      id: "turnover",
      value: formatBillionsRub(v.turnoverBillions),
      label: "млрд ₽ оборот",
      detail: `Годовой объём группы, ${v.turnoverYearLabel} г.`,
      source: "verified",
    },
    {
      id: "b2b",
      value: formatFactPlus(v.b2bClients),
      label: "B2B-партнёров",
      detail: "Студии, сети и оптовики по России",
      source: "verified",
    },
    {
      id: "suppliers",
      value: formatFactPlus(v.supplyPartners),
      label: "поставщиков",
      detail: `Плантации и частные фермы — ${SVA_SUPPLY_GEOGRAPHY_SHORT}`,
      source: "verified",
    },
    {
      id: "experience",
      value: formatFactPlus(v.expertiseYears),
      label: "лет на рынке",
      detail: "Экспертиза закупок и логистики команды",
      source: "verified",
    },
  ];
}

export type CompanyCatalogStats = {
  products_in_stock: number;
  products_in_transit: number;
  categories_count: number;
  countries_count: number;
  suppliers_count: number;
  sku_positions_in_stock: number;
};

export function buildCatalogFactCards(stats: CompanyCatalogStats): CompanyFactCard[] {
  const cards: CompanyFactCard[] = [];

  if (stats.sku_positions_in_stock > 0) {
    cards.push({
      id: "sku",
      value: formatFactPlus(stats.sku_positions_in_stock),
      label: "позиций в каталоге",
      detail: `${formatFactPlus(stats.products_in_stock)} наименований на складе`,
      source: "catalog",
    });
  }

  if (stats.categories_count > 0) {
    cards.push({
      id: "categories",
      value: formatFactPlus(stats.categories_count),
      label: "категорий",
      detail: "От розы до декора — в одном кабинете",
      source: "catalog",
    });
  }

  if (stats.countries_count > 0) {
    cards.push({
      id: "countries",
      value: formatFactPlus(stats.countries_count),
      label: "стран происхождения",
      detail: `Россия, Китай, Эквадор, Нидерланды и другие страны`,
      source: "catalog",
    });
  }

  if (stats.suppliers_count > 0) {
    cards.push({
      id: "suppliers-live",
      value: formatFactPlus(stats.suppliers_count),
      label: "в предзаказе «в пути»",
      detail: "Активные поставщики в разделе «в пути»",
      source: "catalog",
    });
  }

  if (stats.products_in_transit > 0) {
    cards.push({
      id: "transit",
      value: formatFactPlus(stats.products_in_transit),
      label: "наименований в пути",
      detail: "Предзаказ до прихода на склад",
      source: "catalog",
    });
  }

  return cards;
}

/** Витрина: корпоративные факты + живой срез каталога. */
export function mergeFactCards(catalog?: CompanyCatalogStats | null): CompanyFactCard[] {
  const verified = buildVerifiedFactCards();
  if (!catalog) {
    return verified;
  }
  return [...verified, ...buildCatalogFactCards(catalog)];
}
