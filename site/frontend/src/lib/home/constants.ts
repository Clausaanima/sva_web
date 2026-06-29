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

export const SVA_TAGLINE = "Оптовая цветочная компания нового формата";

export const SVA_INTRO =
  "Склад, предзаказ и менеджер — в одном кабинете для вашей компании.";

/** Семь принципов работы SVA. */
export type SvaValue = {
  num: number;
  title: string;
  shortTitle: string;
  description: string;
  icon: LucideIcon;
};

export const SVA_VALUES: SvaValue[] = [
  {
    num: 1,
    title: "Разнообразие",
    shortTitle: "Ассортимент",
    description:
      "Всё нужное в одном месте: широкий и востребованный ассортимент, актуальный под меняющийся рынок.",
    icon: Layers,
  },
  {
    num: 2,
    title: "Качество",
    shortTitle: "Качество",
    description:
      "Цветы высочайшего уровня — выгода и удовольствие от работы с продукцией SVA.",
    icon: Sparkles,
  },
  {
    num: 3,
    title: "Скорость",
    shortTitle: "Скорость",
    description:
      "Чёткие процессы без потери качества — своевременность при любых объёмах.",
    icon: Zap,
  },
  {
    num: 4,
    title: "Открытость",
    shortTitle: "Открытость",
    description:
      "Прозрачные процессы: честность, ответственность и качество — основа репутации.",
    icon: ShieldCheck,
  },
  {
    num: 5,
    title: "Договорённости",
    shortTitle: "Слово",
    description:
      "Соблюдаем дату, время и цену — на нас можно положиться как на партнёра.",
    icon: Handshake,
  },
  {
    num: 6,
    title: "Регионы",
    shortTitle: "Регионы",
    description:
      "Налаженная доставка в другие города — удобный процесс для региональных клиентов.",
    icon: MapPin,
  },
  {
    num: 7,
    title: "Нам доверяют",
    shortTitle: "Доверие",
    description:
      "Крупнейшие студии и декораторы — долгосрочные отношения через сервис и ответственность.",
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
    description: "Остатки, ростовки, заказ пачками — за минуты",
    href: "/catalog",
    hrefGuest: "/catalog",
    accent: "green",
  },
  {
    id: "fitting-room",
    title: "Примерочная",
    description: "Сравните гамму и масштаб срезок рядом до заказа",
    href: "/fitting-room",
    hrefGuest: "/fitting-room",
    accent: "pink",
  },
  {
    id: "transit",
    title: "Цветы в пути",
    description: "Предзаказ с прозрачными сроками поставки",
    href: "/transit",
    hrefGuest: authRequiredUrl("/transit", "transit"),
    accent: "magenta",
  },
  {
    id: "reorder",
    title: "Сводка закупок",
    description: "Частые позиции и повтор заказа из кабинета",
    href: "/profile",
    hrefGuest: authRequiredUrl("/profile", "profile"),
    accent: "pink",
  },
  {
    id: "help",
    title: "Помощь и менеджер",
    description: "Ответы на вопросы и контакты для согласования заказа",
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
