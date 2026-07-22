"use client";

import { createContext, useContext } from "react";

import type { AdminRole } from "@/lib/admin/access";
import {
  canManageB2BFull,
  canManageContent,
  canManagePlatform,
} from "@/lib/admin/access";

type AdminStaffContextValue = {
  adminRole: AdminRole;
  canManageContent: boolean;
  canManageB2BFull: boolean;
  canManagePlatform: boolean;
};

const AdminStaffContext = createContext<AdminStaffContextValue>({
  adminRole: undefined,
  canManageContent: true,
  canManageB2BFull: true,
  canManagePlatform: false,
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
    canManageB2BFull: canManageB2BFull(adminRole),
    canManagePlatform: canManagePlatform(adminRole),
  };
  return (
    <AdminStaffContext.Provider value={value}>{children}</AdminStaffContext.Provider>
  );
}

export function useAdminStaff() {
  return useContext(AdminStaffContext);
}
