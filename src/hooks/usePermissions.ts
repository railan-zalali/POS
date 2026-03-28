"use client";

import { useAuthStore } from "@/stores/authStore";
import type {
  PermissionModule,
  PermissionAction,
  UserProfile,
} from "@/types/app";

export interface UsePermissionsReturn {
  // Generic permission checks
  canView: (module: PermissionModule) => boolean;
  canCreate: (module: PermissionModule) => boolean;
  canEdit: (module: PermissionModule) => boolean;
  canDelete: (module: PermissionModule) => boolean;
  canImport: (module: PermissionModule) => boolean;
  canManage: (module: PermissionModule) => boolean;
  canCancel: (module: PermissionModule) => boolean;
  can: (module: PermissionModule, action: PermissionAction) => boolean;

  // Role shortcuts
  isAdmin: boolean;
  isManager: boolean;
  isKasir: boolean;
  isGudang: boolean;
  isAkuntan: boolean;

  // Raw access
  profile: UserProfile | null;
  hasPermission: (module: string, action: string) => boolean;
  hasRole: (role: string) => boolean;
}

export function usePermissions(): UsePermissionsReturn {
  const { profile, hasPermission, hasRole } = useAuthStore();

  const can = (module: PermissionModule, action: PermissionAction): boolean => {
    return hasPermission(module, action);
  };

  const canView = (module: PermissionModule): boolean =>
    hasPermission(module, "view");

  const canCreate = (module: PermissionModule): boolean =>
    hasPermission(module, "create");

  const canEdit = (module: PermissionModule): boolean =>
    hasPermission(module, "edit");

  const canDelete = (module: PermissionModule): boolean =>
    hasPermission(module, "delete");

  const canImport = (module: PermissionModule): boolean =>
    hasPermission(module, "import");

  const canManage = (module: PermissionModule): boolean =>
    hasPermission(module, "manage");

  const canCancel = (module: PermissionModule): boolean =>
    hasPermission(module, "cancel");

  const isAdmin = hasRole("admin");
  const isManager = hasRole("manager");
  const isKasir = hasRole("kasir") || hasRole("cashier");
  const isGudang = hasRole("gudang") || hasRole("warehouse");
  const isAkuntan = hasRole("akuntan") || hasRole("accountant");

  return {
    can,
    canView,
    canCreate,
    canEdit,
    canDelete,
    canImport,
    canManage,
    canCancel,
    isAdmin,
    isManager,
    isKasir,
    isGudang,
    isAkuntan,
    profile,
    hasPermission,
    hasRole,
  };
}
