import type { AdminRole } from "@/lib/admin/access";
import { fetchMeProfile } from "@/lib/api/auth-api";
import { hasClientSession } from "./session";

export type StaffAccessStatus =
  | { kind: "no_token" }
  | { kind: "staff"; adminRole: AdminRole }
  | { kind: "not_staff" }
  | { kind: "api_error"; message: string };

export async function checkStaffAccess(): Promise<StaffAccessStatus> {
  if (!hasClientSession()) {
    return { kind: "no_token" };
  }
  try {
    const me = await fetchMeProfile();
    if (me.is_staff) {
      return { kind: "staff", adminRole: me.admin_role };
    }
    return { kind: "not_staff" };
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Не удалось связаться с API";
    return { kind: "api_error", message };
  }
}

/** @deprecated use checkStaffAccess */
export async function fetchIsStaff(): Promise<boolean> {
  const s = await checkStaffAccess();
  return s.kind === "staff";
}
