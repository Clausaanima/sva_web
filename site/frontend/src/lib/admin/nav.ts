export type AdminNavItem = {
  href: string;
  label: string;
  exact?: boolean;
  requiresContentAccess?: boolean;
};

export type AdminNavGroup = {
  id: string;
  label: string;
  requiresContentAccess?: boolean;
  items: AdminNavItem[];
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "b2b",
    label: "B2B-доступ",
    items: [
      { href: "/admin", label: "Обзор", exact: true },
      { href: "/admin/users", label: "Пользователи" },
      { href: "/admin/clients", label: "Контрагенты" },
      { href: "/admin/users/new", label: "Создать пользователя" },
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
      { href: "/admin/content/seasonality", label: "Сезонность" },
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
): { group: AdminNavGroup; items: AdminNavItem[] }[] {
  return groups
    .filter((g) => !g.requiresContentAccess || canContent)
    .map((group) => ({
      group,
      items: group.items.filter(
        (item) => !item.requiresContentAccess || canContent,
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
