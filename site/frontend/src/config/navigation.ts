import type { LucideIcon } from "lucide-react";
import {
  CircleHelp,
  Flower2,
  Home,
  LayoutGrid,
  ShoppingCart,
  Truck,
  User,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  guestOnly?: boolean;
  guestReason?: "cart" | "profile" | "transit";
};

/** Текстовые разделы в шапке (desktop). */
export const HEADER_NAV: NavItem[] = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/catalog", label: "Каталог", icon: LayoutGrid },
  { href: "/seasonality", label: "Сезонность", icon: Flower2 },
];

/** Иконки справа в шапке. */
export const HEADER_ICON_NAV: NavItem[] = [
  { href: "/cart", label: "Корзина", icon: ShoppingCart, guestOnly: true, guestReason: "cart" },
  { href: "/faq", label: "Помощь", icon: CircleHelp },
  { href: "/profile", label: "Кабинет", icon: User, guestOnly: true, guestReason: "profile" },
];

/** Нижняя навигация (mobile). */
export const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/catalog", label: "Каталог", icon: LayoutGrid },
  {
    href: "/transit",
    label: "В пути",
    icon: Truck,
    guestOnly: true,
    guestReason: "transit",
  },
  { href: "/cart", label: "Корзина", icon: ShoppingCart, guestOnly: true, guestReason: "cart" },
  { href: "/profile", label: "Кабинет", icon: User, guestOnly: true, guestReason: "profile" },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  if (href === "/catalog") {
    return pathname === "/catalog" || pathname.startsWith("/catalog/");
  }
  if (href === "/transit") {
    return pathname === "/transit" || pathname.startsWith("/transit/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
