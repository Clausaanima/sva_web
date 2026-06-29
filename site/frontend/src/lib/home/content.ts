import type { LucideIcon } from "lucide-react";
import { Headphones, ShoppingBag, Sparkles, Truck } from "lucide-react";

export const HERO_STATS = [
  { value: "2 мин", label: "типовой заказ" },
  { value: "24/7", label: "кабинет всегда открыт" },
  { value: "сейчас", label: "актуальные остатки" },
] as const;

export type HomeNewsItem = {
  id: string;
  date: string;
  tag: string;
  title: string;
  excerpt: string;
  href: string;
  priority: "high" | "normal";
};

/** Важные новости (MVP: редакция; позже — CMS / API). */
export const HOME_NEWS: HomeNewsItem[] = [
  {
    id: "b2b-cabinet",
    date: "2026-05-20",
    tag: "Платформа",
    title: "Запущен B2B-кабинет SVA Flora",
    excerpt:
      "Каталог, корзина «в наличии» и «в пути», оформление заказов и история — в одном окне. Вход для партнёров уже открыт.",
    href: "/catalog",
    priority: "high",
  },
  {
    id: "transit",
    date: "2026-05-15",
    tag: "Предзаказ",
    title: "Раздел «Цветы в пути» для проектных заказов",
    excerpt:
      "Бронируйте позиции до прихода на склад. Отдельное оформление предзаказа — без смешения со складом.",
    href: "/transit",
    priority: "high",
  },
  {
    id: "regions",
    date: "2026-05-01",
    tag: "Логистика",
    title: "Доставка в регионы — понятный процесс",
    excerpt:
      "Согласование сроков и адреса с менеджером. Прозрачные статусы заказа в личном кабинете.",
    href: "/faq",
    priority: "normal",
  },
];

export type TeamRole = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

/** Роли команды SVA Flora Group. */
export const SVA_TEAM_ROLES: TeamRole[] = [
  {
    id: "buyers",
    title: "Закупки и ассортимент",
    description:
      "Профессиональные закупщики следят за рынком и формируют востребованную линейку.",
    icon: ShoppingBag,
  },
  {
    id: "logistics",
    title: "Логистика и регионы",
    description:
      "Чёткие сроки, доставка в города России, контроль цепочки от склада до клиента.",
    icon: Truck,
  },
  {
    id: "b2b",
    title: "B2B-поддержка",
    description:
      "Менеджеры согласуют заказ, документы и нестандартные запросы в Телеграм, Ватсап и по телефону.",
    icon: Headphones,
  },
  {
    id: "digital",
    title: "Цифровой сервис",
    description:
      "Платформа, актуальные остатки и прозрачные статусы — меньше ручной рутины.",
    icon: Sparkles,
  },
];

