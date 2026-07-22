import type { Metadata } from "next";

import { AdminShell } from "@/components/features/admin/admin-shell";
import { requireStaffSession } from "@/lib/auth/server-staff-access";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireStaffSession();
  return <AdminShell>{children}</AdminShell>;
}
