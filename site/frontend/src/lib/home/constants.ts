import {
  Globe,
  Handshake,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { authRequiredUrl } from "@/lib/auth/access";

/** Контакты SVA Flora Group */
export const SVA_CONTACT = {
  phone: "+7 995 880-00-58",
  phoneHref: "tel:+79958800058",
  email: "main@svaflora.ru",
  emailHref: "mailto:main@svaflora.ru",
} as const;

/** Соцсети и каналы компании */
export const SVA_SOCIAL = [
  {
    id: "instagram",
    label: "Instagram",
    href: "https://instagram.com/svaflora?igshid=YmMyMTA2M2Y=",
  },
  {
    id: "telegram",
    label: "Телеграм",
    href: "https://t.me/svaflora",
  },
  {
    id: "max",
    label: "MAX",
    href: "https://max.ru/id235308747712_biz",
  },
] as const;

/** Склад / самовывоз */
export const SVA_LOCATION = {
  hours: "08:00–19:00 ежедневно",
  address: "г. Москва, ул. Дорогобужская, 14, ст. 29",
  /** lon, lat — Дорогобужская 14 стр. 29 */
  lon: 37.414481,
  lat: 55.713588,
  mapsUrl:
    "https://yandex.ru/maps/?text=%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0%2C%20%D1%83%D0%BB.%20%D0%94%D0%BE%D1%80%D0%BE%D0%B3%D0%BE%D0%B1%D1%83%D0%B6%D1%81%D0%BA%D0%B0%D1%8F%2C%2014%2C%20%D1%81%D1%82%D1%80.%2029",
} as const;

export const SVA_TAGLINE = "Оптовая цветочная компания нового формата";

/** География каналов поставки (копирайт главной и фактов). */
export const SVA_SUPPLY_GEOGRAPHY_SHORT =
  "от России до Китая, Эквадора и Нидерланд";
export const SVA_SUPPLY_GEOGRAPHY =
  `Поставщики ${SVA_SUPPLY_GEOGRAPHY_SHORT} — плантации и частные фермеры по всему миру.`;

export const SVA_INTRO =
  "Склад, предзаказ и менеджер — в одном кабинете для вашей компании.";

/** Семь принципов работы SVA. */
export type SvaValue = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export const SVA_VALUES: SvaValue[] = [
  {
    id: "variety",
    title: "Разнообразие",
    description:
      `${SVA_SUPPLY_GEOGRAPHY} Розы, экзотика и сезон — в каталоге видно, что на складе и что в пути.`,
    icon: Layers,
  },
  {
    id: "quality",
    title: "Качество",
    description:
      "Контроль на приёмке и в холодильниках. Срезка одного уровня — стабильный результат в работе студии или декоратора.",
    icon: Sparkles,
  },
  {
    id: "speed",
    title: "Скорость",
    description:
      "Комплектация под объём заказа и отгрузка в согласованное окно. Крупные партии — без сдвига сроков.",
    icon: Zap,
  },
  {
    id: "openness",
    title: "Открытость",
    description:
      "Остатки и статусы в кабинете, без скрытых условий. Если меняется срок или состав — сообщаем сразу.",
    icon: ShieldCheck,
  },
  {
    id: "commitments",
    title: "Договорённости",
    description:
      "Цена, дата и состав заказа фиксируются до отгрузки. Работаем по договору и закрывающим документам.",
    icon: Handshake,
  },
  {
    id: "regions",
    title: "Регионы",
    description:
      "Доставка по России: адрес и срок согласуем с менеджером, статус отслеживается в кабинете.",
    icon: MapPin,
  },
  {
    id: "trust",
    title: "Нам доверяют",
    description:
      "Студии, декораторы и оптовые точки — от разовых заказов до регулярных поставок.",
    icon: Globe,
  },
];

export type HomeQuickAction = {
  id: string;
  title: string;
  description: string;
  href: string;
  hrefGuest: string;
  accent: "green" | "magenta" | "pink";
};

export const HOME_QUICK_ACTIONS: HomeQuickAction[] = [
  {
    id: "catalog",
    title: "Каталог в наличии",
    description: "Остатки в реальном времени",
    href: "/catalog",
    hrefGuest: "/catalog",
    accent: "green",
  },
  {
    id: "seasonality",
    title: "Сезонность",
    description: "Сезон, поставки, обзор рынка",
    href: "/seasonality",
    hrefGuest: "/seasonality",
    accent: "pink",
  },
  {
    id: "transit",
    title: "Цветы в пути",
    description: "Предзаказ до прихода",
    href: "/transit",
    hrefGuest: authRequiredUrl("/transit", "transit"),
    accent: "magenta",
  },
  {
    id: "reorder",
    title: "Сводка закупок",
    description: "Повтор заказа из кабинета",
    href: "/profile",
    hrefGuest: authRequiredUrl("/profile", "profile"),
    accent: "pink",
  },
  {
    id: "help",
    title: "Помощь и менеджер",
    description: "FAQ и контакты",
    href: "/faq",
    hrefGuest: "/faq",
    accent: "green",
  },
];

/** Заглушка категорий для гостей (§2.1 site_pages_structure). */
export const HOME_FALLBACK_CATEGORIES = [
  "Розы",
  "Пионы",
  "Тюльпаны",
  "Гортензии",
  "Эустомы",
  "Хризантемы",
  "Гвоздики",
  "Альстромерии",
] as const;

export const HOME_FAQ_PREVIEW_LIMIT = 4;

/** @deprecated Используйте компонент `SvaFloraLogo`. */
export const SVA_LOGO_SRC = "/brand/sva-flora-logo-black.png";
