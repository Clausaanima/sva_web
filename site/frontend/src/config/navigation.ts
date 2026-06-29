import type { LucideIcon } from "lucide-react";
import {
  CircleHelp,
  Flower2,
  Home,
  LayoutGrid,
  ShoppingCart,
  Sparkles,
  User,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Основная навигация MVP — documentation/06_page_descriptions/01 §1.2 */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/catalog", label: "Каталог", icon: LayoutGrid },
  { href: "/seasonality", label: "Сезонность", icon: Flower2 },
  { href: "/fitting-room", label: "Примерочная", icon: Sparkles },
  { href: "/cart", label: "Корзина", icon: ShoppingCart },
  { href: "/faq", label: "Помощь", icon: CircleHelp },
  { href: "/profile", label: "Кабинет", icon: User },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
