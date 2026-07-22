import type { AdminRole } from "@/lib/admin/access";

export type AdminNavItem = {
  href: string;
  label: string;
  exact?: boolean;
  requiresContentAccess?: boolean;
  requiresFullAccess?: boolean;
  requiresPlatformAccess?: boolean;
};

export type AdminNavGroup = {
  id: string;
  label: string;
  requiresContentAccess?: boolean;
  requiresPlatformAccess?: boolean;
  items: AdminNavItem[];
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "b2b",
    label: "B2B-доступ",
    items: [
      { href: "/admin", label: "Обзор", exact: true },
      { href: "/admin/users", label: "Пользователи" },
      {
        href: "/admin/clients",
        label: "Контрагенты",
        requiresFullAccess: true,
      },
      {
        href: "/admin/managers",
        label: "Менеджеры",
        requiresFullAccess: true,
      },
      {
        href: "/admin/sync-1c",
        label: "Синхронизация 1С",
        requiresFullAccess: true,
      },
      {
        href: "/admin/sync-1c/orders",
        label: "Синхронизация заказов 1С",
        requiresFullAccess: true,
      },
      {
        href: "/admin/users/new",
        label: "Создать пользователя",
        requiresFullAccess: true,
      },
    ],
  },
  {
    id: "content",
    label: "Контент сайта",
    requiresContentAccess: true,
    items: [
      { href: "/admin/content", label: "Обзор", exact: true },
      { href: "/admin/content/products", label: "Товары" },
      { href: "/admin/content/categories", label: "Категории" },
      { href: "/admin/content/faq", label: "Вопросы и ответы" },
      { href: "/admin/content/banners", label: "Баннеры" },
      { href: "/admin/content/home-stock", label: "Сегодня на складе" },
      { href: "/admin/content/seasonality", label: "Сезонность" },
      { href: "/admin/content/supplies", label: "Поставки" },
      { href: "/admin/content/market-overview", label: "Обзор рынка" },
      { href: "/admin/content/sync-1c", label: "Синхронизация 1С" },
    ],
  },
  {
    id: "platform",
    label: "Платформа",
    requiresPlatformAccess: true,
    items: [
      { href: "/admin/platform/ops", label: "Состояние и техработы", exact: true },
      { href: "/admin/platform/staff", label: "Админ-аккаунты" },
    ],
  },
  {
    id: "help",
    label: "Справка",
    items: [
      { href: "/admin/help", label: "Инструкция B2B" },
      {
        href: "/admin/content/help",
        label: "Инструкция контента",
        requiresContentAccess: true,
      },
    ],
  },
];

export function flattenAdminNav(
  groups: AdminNavGroup[],
  canContent: boolean,
  canFull: boolean = true,
  canPlatform: boolean = false,
): { group: AdminNavGroup; items: AdminNavItem[] }[] {
  return groups
    .filter((g) => !g.requiresContentAccess || canContent)
    .filter((g) => !g.requiresPlatformAccess || canPlatform)
    .map((group) => ({
      group,
      items: group.items.filter(
        (item) =>
          (!item.requiresContentAccess || canContent) &&
          (!item.requiresFullAccess || canFull) &&
          (!item.requiresPlatformAccess || canPlatform),
      ),
    }))
    .filter((g) => g.items.length > 0);
}

export function isAdminNavActive(pathname: string, item: AdminNavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export type { AdminRole };
