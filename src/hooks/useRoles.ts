'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/app'

// ─── Types ────────────────────────────────────────────────────────────────────

export type Role = Tables<'roles'>
export type Permission = Tables<'permissions'>
export type RolePermission = Tables<'role_permissions'>

export type RoleInsert = TablesInsert<'roles'>
export type RoleUpdate = TablesUpdate<'roles'>

export interface RoleWithPermissions extends Role {
  role_permissions: Array<{
    id: string
    permission_id: string
    permissions: Permission | null
  }>
}

export interface PermissionGroup {
  module: string
  permissions: Permission[]
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useRoles() {
  const [roles, setRoles] = useState<RoleWithPermissions[]>([])
  const [allPermissions, setAllPermissions] = useState<Permission[]>([])
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch roles ────────────────────────────────────────────────────────────

  const fetchRoles = useCallback(async (): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('roles')
        .select(
          `
          id,
          name,
          display_name,
          description,
          is_system,
          created_at,
          updated_at,
          role_permissions (
            id,
            permission_id,
            permissions (
              id,
              module,
              action,
              description
            )
          )
        `
        )
        .order('name', { ascending: true })

      if (fetchError) {
        console.error('[useRoles] fetchRoles:', fetchError.message)
        setError(fetchError.message)
        return
      }

      setRoles((data ?? []) as unknown as RoleWithPermissions[])
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat data peran pengguna'
      console.error('[useRoles] fetchRoles unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── Fetch all permissions ──────────────────────────────────────────────────

  const fetchPermissions = useCallback(async (): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('permissions')
        .select('*')
        .order('module', { ascending: true })
        .order('action', { ascending: true })

      if (fetchError) {
        console.error('[useRoles] fetchPermissions:', fetchError.message)
        setError(fetchError.message)
        return
      }

      const perms = data ?? []
      setAllPermissions(perms)

      // Group by module
      const grouped: Record<string, Permission[]> = {}
      for (const perm of perms) {
        if (!grouped[perm.module]) {
          grouped[perm.module] = []
        }
        grouped[perm.module].push(perm)
      }

      const groups: PermissionGroup[] = Object.entries(grouped)
        .map(([module, permissions]) => ({ module, permissions }))
        .sort((a, b) => a.module.localeCompare(b.module))

      setPermissionGroups(groups)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat data izin akses'
      console.error('[useRoles] fetchPermissions unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── Create role ────────────────────────────────────────────────────────────

  const createRole = useCallback(
    async (data: {
      name: string
      displayName: string
      description?: string
    }): Promise<string | null> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Guard: check for duplicate name
        const { data: existing, error: checkError } = await supabase
          .from('roles')
          .select('id')
          .eq('name', data.name)
          .maybeSingle()

        if (checkError) {
          console.error('[useRoles] createRole check:', checkError.message)
          setError(checkError.message)
          return null
        }

        if (existing) {
          setError(`Nama peran "${data.name}" sudah digunakan`)
          return null
        }

        const roleInsert: RoleInsert = {
          name: data.name,
          display_name: data.displayName,
          description: data.description ?? null,
          is_system: false,
        }

        const { data: inserted, error: insertError } = await supabase
          .from('roles')
          .insert(roleInsert)
          .select('id')
          .single()

        if (insertError) {
          console.error('[useRoles] createRole insert:', insertError.message)
          setError(insertError.message)
          return null
        }

        await fetchRoles()
        return inserted.id
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal membuat peran pengguna'
        console.error('[useRoles] createRole unexpected:', err)
        setError(msg)
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [fetchRoles]
  )

  // ── Update role ────────────────────────────────────────────────────────────

  const updateRole = useCallback(
    async (
      id: string,
      data: { displayName?: string; description?: string }
    ): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Guard: cannot update system roles' core info
        const { data: role, error: fetchError } = await supabase
          .from('roles')
          .select('is_system, name')
          .eq('id', id)
          .single()

        if (fetchError || !role) {
          console.error('[useRoles] updateRole fetch:', fetchError?.message)
          setError('Peran tidak ditemukan')
          return false
        }

        if (role.is_system) {
          setError(
            `Peran sistem "${role.name}" tidak dapat dimodifikasi`
          )
          return false
        }

        const updateData: RoleUpdate = {
          updated_at: new Date().toISOString(),
        }

        if (data.displayName !== undefined) {
          updateData.display_name = data.displayName
        }
        if (data.description !== undefined) {
          updateData.description = data.description
        }

        const { error: updateError } = await supabase
          .from('roles')
          .update(updateData)
          .eq('id', id)

        if (updateError) {
          console.error('[useRoles] updateRole update:', updateError.message)
          setError(updateError.message)
          return false
        }

        await fetchRoles()
        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memperbarui peran pengguna'
        console.error('[useRoles] updateRole unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [fetchRoles]
  )

  // ── Delete role ────────────────────────────────────────────────────────────
  // Only non-system roles can be deleted. Also checks if any user has this role.

  const deleteRole = useCallback(
    async (id: string): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Guard: cannot delete system roles
        const { data: role, error: fetchError } = await supabase
          .from('roles')
          .select('is_system, name')
          .eq('id', id)
          .single()

        if (fetchError || !role) {
          console.error('[useRoles] deleteRole fetch:', fetchError?.message)
          setError('Peran tidak ditemukan')
          return false
        }

        if (role.is_system) {
          setError(`Peran sistem "${role.name}" tidak dapat dihapus`)
          return false
        }

        // Guard: check if any user has this role assigned
        const { count, error: countError } = await supabase
          .from('user_roles')
          .select('id', { count: 'exact', head: true })
          .eq('role_id', id)

        if (countError) {
          console.error('[useRoles] deleteRole count:', countError.message)
          setError(countError.message)
          return false
        }

        if (count && count > 0) {
          setError(
            `Peran "${role.name}" tidak dapat dihapus karena masih digunakan oleh ${count} pengguna`
          )
          return false
        }

        // Remove role_permissions first (FK)
        const { error: rpDeleteError } = await supabase
          .from('role_permissions')
          .delete()
          .eq('role_id', id)

        if (rpDeleteError) {
          console.error(
            '[useRoles] deleteRole – remove role_permissions:',
            rpDeleteError.message
          )
          setError(rpDeleteError.message)
          return false
        }

        // Delete the role
        const { error: deleteError } = await supabase
          .from('roles')
          .delete()
          .eq('id', id)

        if (deleteError) {
          console.error('[useRoles] deleteRole delete:', deleteError.message)
          setError(deleteError.message)
          return false
        }

        setRoles((prev) => prev.filter((r) => r.id !== id))
        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal menghapus peran pengguna'
        console.error('[useRoles] deleteRole unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Update role permissions ────────────────────────────────────────────────
  // Replaces ALL permissions for a role with the provided permissionIds list.
  // Strategy: delete existing → insert new (simpler than diff-based approach).

  const updateRolePermissions = useCallback(
    async (roleId: string, permissionIds: string[]): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Guard: cannot modify permissions of system roles
        const { data: role, error: fetchError } = await supabase
          .from('roles')
          .select('is_system, name')
          .eq('id', roleId)
          .single()

        if (fetchError || !role) {
          console.error(
            '[useRoles] updateRolePermissions fetch:',
            fetchError?.message
          )
          setError('Peran tidak ditemukan')
          return false
        }

        if (role.is_system) {
          setError(
            `Izin akses untuk peran sistem "${role.name}" tidak dapat dimodifikasi`
          )
          return false
        }

        // 1. Delete all current role_permissions for this role
        const { error: deleteError } = await supabase
          .from('role_permissions')
          .delete()
          .eq('role_id', roleId)

        if (deleteError) {
          console.error(
            '[useRoles] updateRolePermissions delete:',
            deleteError.message
          )
          setError(deleteError.message)
          return false
        }

        // 2. Insert new permission rows (if any)
        if (permissionIds.length > 0) {
          const rows: TablesInsert<'role_permissions'>[] = permissionIds.map(
            (permissionId) => ({
              role_id: roleId,
              permission_id: permissionId,
            })
          )

          const { error: insertError } = await supabase
            .from('role_permissions')
            .insert(rows)

          if (insertError) {
            console.error(
              '[useRoles] updateRolePermissions insert:',
              insertError.message
            )
            setError(insertError.message)
            return false
          }
        }

        // Refresh roles so the UI reflects the changes
        await fetchRoles()
        return true
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui izin akses peran'
        console.error('[useRoles] updateRolePermissions unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [fetchRoles]
  )

  // ── Get single role with permissions ──────────────────────────────────────

  const getRole = useCallback(
    async (id: string): Promise<RoleWithPermissions | null> => {
      const supabase = createClient()
      try {
        const { data, error: fetchError } = await supabase
          .from('roles')
          .select(
            `
            id,
            name,
            display_name,
            description,
            is_system,
            created_at,
            updated_at,
            role_permissions (
              id,
              permission_id,
              permissions (
                id,
                module,
                action,
                description
              )
            )
          `
          )
          .eq('id', id)
          .single()

        if (fetchError) {
          console.error('[useRoles] getRole:', fetchError.message)
          return null
        }

        return data as unknown as RoleWithPermissions
      } catch (err) {
        console.error('[useRoles] getRole unexpected:', err)
        return null
      }
    },
    []
  )

  // ── Get permission IDs for a role ──────────────────────────────────────────

  const getRolePermissionIds = useCallback(
    (roleId: string): string[] => {
      const role = roles.find((r) => r.id === roleId)
      if (!role) return []
      return role.role_permissions.map((rp) => rp.permission_id)
    },
    [roles]
  )

  // ── Check if a role has a specific permission ──────────────────────────────

  const roleHasPermission = useCallback(
    (roleId: string, module: string, action: string): boolean => {
      const role = roles.find((r) => r.id === roleId)
      if (!role) return false

      return role.role_permissions.some(
        (rp) =>
          rp.permissions?.module === module &&
          rp.permissions?.action === action
      )
    },
    [roles]
  )

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchRoles()
    fetchPermissions()
  }, [fetchRoles, fetchPermissions])

  // ── Computed ───────────────────────────────────────────────────────────────

  const systemRoles = roles.filter((r) => r.is_system === true)
  const customRoles = roles.filter((r) => r.is_system !== true)

  return {
    roles,
    systemRoles,
    customRoles,
    allPermissions,
    permissionGroups,
    isLoading,
    error,

    fetchRoles,
    fetchPermissions,
    createRole,
    updateRole,
    deleteRole,
    updateRolePermissions,
    getRole,
    getRolePermissionIds,
    roleHasPermission,
  }
}
