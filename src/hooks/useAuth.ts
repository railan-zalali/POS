'use client'

import { useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import type { UserProfile } from '@/types/app'

type UserRolePermission = {
  permissions: {
    module: string
    action: string
  } | null
}

type UserRoleRelation = {
  roles: {
    name: string
    role_permissions: UserRolePermission[] | null
  } | null
}

type UserProfileQueryResult = {
  id: string
  full_name: string
  phone: string | null
  avatar_url: string | null
  employee_id: string | null
  status: 'active' | 'inactive' | 'suspended' | null
  user_roles: UserRoleRelation[] | null
}

export function useAuth() {
  const { user, profile, isLoading, setUser, setProfile, setLoading, signOut } =
    useAuthStore()

  const supabase = createClient()

  const fetchProfile = useCallback(
    async (userId: string, userEmail?: string): Promise<UserProfile | null> => {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select(
            `
            id,
            full_name,
            phone,
            avatar_url,
            employee_id,
            status,
            user_roles (
              roles (
                name,
                role_permissions (
                  permissions (
                    module,
                    action
                  )
                )
              )
            )
          `
          )
          .eq('id', userId)
          .single()

        if (error || !data) {
          console.error('[useAuth] Failed to fetch profile:', error?.message)
          return null
        }

        const profileData = data as UserProfileQueryResult

        const roles = (profileData.user_roles ?? [])
          .map((userRole) => userRole.roles?.name)
          .filter((role): role is string => Boolean(role))

        const permissions = (profileData.user_roles ?? [])
          .flatMap((userRole) =>
            (userRole.roles?.role_permissions ?? [])
              .map((rolePermission) => {
                const moduleName = rolePermission.permissions?.module
                const actionName = rolePermission.permissions?.action

                if (!moduleName || !actionName) return null
                return `${moduleName}.${actionName}`
              })
              .filter((permission): permission is string => Boolean(permission)),
          )
          .filter((permission): permission is string => Boolean(permission))

        return {
          id: profileData.id,
          email: userEmail,
          full_name: profileData.full_name,
          phone: profileData.phone ?? null,
          avatar_url: profileData.avatar_url ?? null,
          employee_id: profileData.employee_id ?? null,
          status: profileData.status ?? 'active',
          roles,
          permissions,
        }
      } catch (err) {
        console.error('[useAuth] Unexpected error fetching profile:', err)
        return null
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  useEffect(() => {
    let mounted = true

    const initAuth = async () => {
      setLoading(true)
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!mounted) return

        if (session?.user) {
          setUser(session.user)
          const fetchedProfile = await fetchProfile(
            session.user.id,
            session.user.email
          )
          if (mounted && fetchedProfile) {
            setProfile(fetchedProfile)
          }
        } else {
          setUser(null)
          setProfile(null)
        }
      } catch (err) {
        console.error('[useAuth] Init error:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initAuth()

    // Subscribe to auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      switch (event) {
        case 'SIGNED_IN':
          if (session?.user) {
            setUser(session.user)
            const fetchedProfile = await fetchProfile(
              session.user.id,
              session.user.email
            )
            if (mounted && fetchedProfile) {
              setProfile(fetchedProfile)
            }
          }
          break

        case 'SIGNED_OUT':
          signOut()
          break

        case 'TOKEN_REFRESHED':
          if (session?.user) {
            setUser(session.user)
          }
          break

        case 'USER_UPDATED':
          if (session?.user) {
            setUser(session.user)
            const updatedProfile = await fetchProfile(
              session.user.id,
              session.user.email
            )
            if (mounted && updatedProfile) {
              setProfile(updatedProfile)
            }
          }
          break

        default:
          break
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { user, profile, isLoading }
}
