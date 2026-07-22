import type { LucideIcon } from "lucide-react";
import {
  Camera,
  Crown,
  FileText,
  Headphones,
  Package,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";

import { SVA_SUPPLY_GEOGRAPHY_SHORT } from "@/lib/home/constants";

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
  /** Акцентная плитка в пазле (контент, соцсети). */
  highlight?: boolean;
};

export type TeamGroup = {
  id: string;
  title: string;
  intro: string;
  roles: TeamRole[];
};

/** Команда SVA — по функциям; персональный менеджер только в блоке контакта внизу. */
export const SVA_TEAM_GROUPS: TeamGroup[] = [
  {
    id: "leadership",
    title: "Руководство",
    intro: "Стратегия и стандарты сервиса.",
    roles: [
      {
        id: "leaders",
        title: "Руководители",
        description:
          "Развитие ассортимента, партнёрства и качество процессов — от закупки до отгрузки.",
        icon: Crown,
      },
    ],
  },
  {
    id: "managers",
    title: "Менеджеры B2B",
    intro: "Сопровождение заказа.",
    roles: [
      {
        id: "b2b-support",
        title: "Поддержка партнёров",
        description:
          "Кабинет, статусы заказа, подбор позиций и ответы по ассортименту.",
        icon: Headphones,
      },
    ],
  },
  {
    id: "supply",
    title: "Закупки",
    intro: "Линейка под опт.",
    roles: [
      {
        id: "buyers",
        title: "Закупщики",
        description: `География ${SVA_SUPPLY_GEOGRAPHY_SHORT} — отбор сортов и остатков.`,
        icon: ShoppingBag,
      },
    ],
  },
  {
    id: "warehouse",
    title: "Склад",
    intro: "Приёмка и хранение.",
    roles: [
      {
        id: "warehouse-staff",
        title: "Кладовщики",
        description:
          "Приёмка, размещение в холодильниках, комплектация и контроль перед отгрузкой.",
        icon: Package,
      },
    ],
  },
  {
    id: "operations",
    title: "Логистика",
    intro: "От склада до клиента.",
    roles: [
      {
        id: "logistics",
        title: "Логистика",
        description: "Маршруты, отгрузка и доставка в регионы — в согласованные сроки.",
        icon: Truck,
      },
    ],
  },
  {
    id: "backoffice",
    title: "Документы",
    intro: "Юридическая и бухгалтерская поддержка.",
    roles: [
      {
        id: "legal-finance",
        title: "Юристы и бухгалтерия",
        description:
          "Договоры, УПД, счета и закрывающие — всё по правилам B2B без лишней переписки.",
        icon: FileText,
      },
    ],
  },
  {
    id: "content",
    title: "Контент",
    intro: "Витрина бренда.",
    roles: [
      {
        id: "photo-social",
        title: "Фото и соцсети",
        description:
          "Съёмка срезки на складе, каталог и лента — чтобы видеть товар до заказа.",
        icon: Camera,
        highlight: true,
      },
    ],
  },
  {
    id: "platform",
    title: "Цифровой сервис",
    intro: "Каталог онлайн.",
    roles: [
      {
        id: "digital",
        title: "Команда платформы",
        description: "Остатки, заказы и статусы в кабинете в реальном времени.",
        icon: Sparkles,
      },
    ],
  },
];
