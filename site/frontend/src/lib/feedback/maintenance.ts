/** Путь заглушки техработ (должен совпадать с app/maintenance). */
export const MAINTENANCE_PATH = "/maintenance";

export function isMaintenanceMode(): boolean {
  const flag = process.env.NEXT_PUBLIC_MAINTENANCE_MODE?.trim().toLowerCase();
  return flag === "true" || flag === "1" || flag === "yes";
}

export function getMaintenanceMessage(): string {
  const custom = process.env.NEXT_PUBLIC_MAINTENANCE_MESSAGE?.trim();
  if (custom) {
    return custom;
  }
  return (
    "Мы обновляем платформу. " +
    "Заказы и остатки скоро снова будут доступны в привычном режиме."
  );
}

export function getMaintenanceEta(): string | null {
  const eta = process.env.NEXT_PUBLIC_MAINTENANCE_ETA?.trim();
  return eta || null;
}

/** Пути, доступные при включённом режиме техработ. */
export function isMaintenanceExemptPath(pathname: string): boolean {
  if (pathname === MAINTENANCE_PATH || pathname.startsWith(`${MAINTENANCE_PATH}/`)) {
    return true;
  }
  if (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/auth-required"
  ) {
    return true;
  }
  if (pathname.startsWith("/_next")) {
    return true;
  }
  if (pathname === "/favicon.ico" || pathname === "/robots.txt") {
    return true;
  }
  if (/\.(?:svg|png|jpe?g|gif|webp|ico|woff2?|ttf|css|js)$/i.test(pathname)) {
    return true;
  }
  return false;
}
