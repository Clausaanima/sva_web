/** Совпадает с backend admin_role. NULL legacy = full. */
export type AdminRole = "full" | "codes_only" | "platform" | null | undefined;

export function canManageContent(adminRole: AdminRole): boolean {
  return adminRole !== "codes_only";
}

export function canManageB2BFull(adminRole: AdminRole): boolean {
  return adminRole !== "codes_only";
}

export function canManagePlatform(adminRole: AdminRole): boolean {
  return adminRole === "platform";
}

export function adminRoleLabel(role: AdminRole): string {
  switch (role) {
    case "platform":
      return "Платформа";
    case "codes_only":
      return "Коды доступа";
    case "full":
      return "Полный доступ";
    default:
      return "Полный доступ";
  }
}
