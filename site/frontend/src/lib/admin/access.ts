/** Совпадает с backend admin_role (фаза 12.7). До миграции — undefined = full. */
export type AdminRole = "full" | "codes_only" | null | undefined;

export function canManageContent(adminRole: AdminRole): boolean {
  return adminRole !== "codes_only";
}
