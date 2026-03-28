"use client";

import { useCallback, useEffect, useState } from "react";
import type { Tables } from "@/types/database";

export type UserProfileRow = Tables<"user_profiles">;
export type UserStatus = NonNullable<UserProfileRow["status"]>;

export interface UserWithRoles extends UserProfileRow {
  email?: string;
  user_roles: Array<{
    id: string;
    role_id: string;
    roles: {
      id: string;
      name: string;
      display_name: string;
      is_system: boolean | null;
    } | null;
  }>;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  full_name: string;
  roleIds: string[];
  phone?: string;
  employeeId?: string;
  avatarUrl?: string;
}

export interface UpdateUserPayload {
  email?: string;
  password?: string;
  full_name?: string;
  roleIds?: string[];
  phone?: string | null;
  employee_id?: string | null;
  avatar_url?: string | null;
  status?: UserStatus;
}

export interface UserFilters {
  search?: string;
  status?: UserStatus;
  roleId?: string;
}

type AdminUserResponse = {
  data?: UserWithRoles | UserWithRoles[];
  error?: string;
};

async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return fetch(input, {
    credentials: "same-origin",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

function normalizeUsersResponse(payload: AdminUserResponse): UserWithRoles[] {
  if (!payload.data) return [];
  return Array.isArray(payload.data) ? payload.data : [payload.data];
}

export function useUsers() {
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async (filters?: UserFilters): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (filters?.status) params.set("status", filters.status);
      if (filters?.roleId) params.set("roleId", filters.roleId);

      const response = await adminFetch(
        `/api/admin/users${params.toString() ? `?${params.toString()}` : ""}`,
      );

      const payload = (await response.json()) as AdminUserResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? `Gagal memuat pengguna (${response.status})`);
      }

      let result = normalizeUsersResponse(payload);

      if (filters?.search) {
        const term = filters.search.toLowerCase();
        result = result.filter(
          (user) =>
            user.full_name.toLowerCase().includes(term) ||
            (user.employee_id ?? "").toLowerCase().includes(term) ||
            (user.email ?? "").toLowerCase().includes(term),
        );
      }

      if (filters?.status) {
        result = result.filter((user) => user.status === filters.status);
      }

      if (filters?.roleId) {
        result = result.filter((user) =>
          user.user_roles.some((ur) => ur.role_id === filters.roleId),
        );
      }

      setUsers(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat data pengguna";
      console.error("[useUsers] fetchUsers unexpected:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getUser = useCallback(async (id: string): Promise<UserWithRoles | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await adminFetch(`/api/admin/users?id=${id}`);
      const payload = (await response.json()) as AdminUserResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? `Gagal memuat user (${response.status})`);
      }

      const user = Array.isArray(payload.data)
        ? payload.data[0] ?? null
        : payload.data ?? null;

      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat user";
      console.error("[useUsers] getUser unexpected:", err);
      setError(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createUser = useCallback(
    async (payload: CreateUserPayload): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await adminFetch("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            email: payload.email,
            password: payload.password,
            full_name: payload.full_name,
            role_ids: payload.roleIds,
            phone: payload.phone ?? null,
            employee_id: payload.employeeId ?? null,
            avatar_url: payload.avatarUrl ?? null,
          }),
        });

        const payloadJson = (await response.json()) as AdminUserResponse & {
          tempPassword?: string;
        };

        if (!response.ok) {
          throw new Error(
            payloadJson.error ?? `Gagal membuat pengguna (${response.status})`,
          );
        }

        await fetchUsers();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal membuat pengguna baru";
        console.error("[useUsers] createUser unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchUsers],
  );

  const updateUser = useCallback(
    async (id: string, data: UpdateUserPayload): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        const payload: Record<string, unknown> = {
          user_id: id,
        };

        if (data.email !== undefined) payload.email = data.email;
        if (data.password !== undefined) payload.password = data.password;
        if (data.full_name !== undefined) payload.full_name = data.full_name;
        if (data.roleIds !== undefined) payload.role_ids = data.roleIds;
        if (data.phone !== undefined) payload.phone = data.phone;
        if (data.employee_id !== undefined) payload.employee_id = data.employee_id;
        if (data.avatar_url !== undefined) payload.avatar_url = data.avatar_url;
        if (data.status !== undefined) payload.status = data.status;

        const response = await adminFetch("/api/admin/users", {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        const responseJson = (await response.json()) as AdminUserResponse;
        if (!response.ok) {
          throw new Error(
            responseJson.error ?? `Gagal memperbarui user (${response.status})`,
          );
        }

        await fetchUsers();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memperbarui data pengguna";
        console.error("[useUsers] updateUser unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchUsers],
  );

  const deleteUser = useCallback(
    async (id: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await adminFetch("/api/admin/users", {
          method: "DELETE",
          body: JSON.stringify({ user_id: id }),
        });

        const payload = (await response.json()) as AdminUserResponse;
        if (!response.ok) {
          throw new Error(payload.error ?? `Gagal menghapus user (${response.status})`);
        }

        setUsers((prev) => prev.filter((user) => user.id !== id));
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Gagal menghapus user";
        console.error("[useUsers] deleteUser unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const resetPassword = useCallback(
    async (id: string): Promise<string | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await adminFetch("/api/admin/users", {
          method: "PUT",
          body: JSON.stringify({ user_id: id }),
        });

        const payload = (await response.json()) as AdminUserResponse & {
          tempPassword?: string;
        };
        if (!response.ok) {
          throw new Error(
            payload.error ?? `Gagal reset password (${response.status})`,
          );
        }

        return payload.tempPassword ?? null;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal mereset password";
        console.error("[useUsers] resetPassword unexpected:", err);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const toggleUserStatus = useCallback(
    async (id: string): Promise<boolean> => {
      const current = users.find((user) => user.id === id);
      const nextStatus: UserStatus =
        current?.status === "active" ? "inactive" : "active";
      return updateUser(id, { status: nextStatus });
    },
    [updateUser, users],
  );

  const suspendUser = useCallback(
    async (id: string): Promise<boolean> => updateUser(id, { status: "suspended" }),
    [updateUser],
  );

  const setUserRoles = useCallback(
    async (userId: string, roleIds: string[]): Promise<boolean> => {
      return updateUser(userId, { roleIds });
    },
    [updateUser],
  );

  const assignRole = useCallback(
    async (userId: string, roleId: string): Promise<boolean> => {
      const current = users.find((user) => user.id === userId);
      const currentRoleIds = current?.user_roles.map((ur) => ur.role_id) ?? [];
      const nextRoleIds = Array.from(new Set([...currentRoleIds, roleId]));
      return setUserRoles(userId, nextRoleIds);
    },
    [setUserRoles, users],
  );

  const removeRole = useCallback(
    async (userId: string, roleId: string): Promise<boolean> => {
      const current = users.find((user) => user.id === userId);
      const currentRoleIds = current?.user_roles.map((ur) => ur.role_id) ?? [];
      if (currentRoleIds.length <= 1) {
        setError(
          "Pengguna harus memiliki minimal satu peran. Tetapkan peran lain terlebih dahulu sebelum menghapus peran ini.",
        );
        return false;
      }

      const nextRoleIds = currentRoleIds.filter((id) => id !== roleId);
      return setUserRoles(userId, nextRoleIds);
    },
    [setUserRoles, users],
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const activeUsers = users.filter((user) => user.status === "active");
  const inactiveUsers = users.filter((user) => user.status === "inactive");
  const suspendedUsers = users.filter((user) => user.status === "suspended");

  return {
    users,
    activeUsers,
    inactiveUsers,
    suspendedUsers,
    isLoading,
    error,
    fetchUsers,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    resetPassword,
    toggleUserStatus,
    suspendUser,
    assignRole,
    removeRole,
    setUserRoles,
  };
}
