"use client";

import { createContext, useContext } from "react";

import type { AdminRole } from "@/lib/admin/access";
import { canManageContent } from "@/lib/admin/access";

type AdminStaffContextValue = {
  adminRole: AdminRole;
  canManageContent: boolean;
};

const AdminStaffContext = createContext<AdminStaffContextValue>({
  adminRole: undefined,
  canManageContent: true,
});

export function AdminStaffProvider({
  adminRole,
  children,
}: {
  adminRole: AdminRole;
  children: React.ReactNode;
}) {
  const value: AdminStaffContextValue = {
    adminRole,
    canManageContent: canManageContent(adminRole),
  };
  return (
    <AdminStaffContext.Provider value={value}>{children}</AdminStaffContext.Provider>
  );
}

export function useAdminStaff() {
  return useContext(AdminStaffContext);
}
