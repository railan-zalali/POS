'use client'

import { useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import type { UserProfile } from '@/types/app'

function AuthInitializer() {
  const { setUser, setProfile, setLoading, signOut } = useAuthStore()
  const supabase = createClient()
  const initialized = useRef(false)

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
          console.warn('[AuthProvider] Failed to fetch profile:', error?.message)
          return null
        }

        const userRoles = (data.user_roles ?? []) as Array<{
          roles: {
            name: string
            role_permissions: Array<{
              permissions: { module: string; action: string } | null
            }>
          } | null
        }>

        const roles = userRoles.map((ur) => ur.roles?.name).filter(Boolean) as string[]

        const permissions = userRoles
          .flatMap((ur) =>
            (ur.roles?.role_permissions ?? []).map((rp) => {
              if (!rp.permissions) return null
              return `${rp.permissions.module}.${rp.permissions.action}`
            })
          )
          .filter(Boolean) as string[]

        const profile: UserProfile = {
          id: data.id,
          email: userEmail,
          full_name: data.full_name,
          phone: data.phone ?? null,
          avatar_url: data.avatar_url ?? null,
          employee_id: data.employee_id ?? null,
          status: (data.status as 'active' | 'inactive' | 'suspended') ?? 'active',
          roles,
          permissions,
        }

        return profile
      } catch (err) {
        console.error('[AuthProvider] Unexpected error fetching profile:', err)
        return null
      }
    },
    [supabase]
  )

  useEffect(() => {
    let mounted = true

    const initAuth = async () => {
      if (initialized.current) return
      initialized.current = true

      setLoading(true)

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!mounted) return

        if (session?.user) {
          setUser(session.user)
          const profile = await fetchProfile(session.user.id, session.user.email)
          if (mounted && profile) {
            setProfile(profile)
          }
        } else {
          setUser(null)
          setProfile(null)
        }
      } catch (err) {
        console.error('[AuthProvider] Session init error:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initAuth()

    // Subscribe to real-time auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      switch (event) {
        case 'SIGNED_IN':
          if (session?.user) {
            setUser(session.user)
            const profile = await fetchProfile(session.user.id, session.user.email)
            if (mounted && profile) {
              setProfile(profile)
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
            const updatedProfile = await fetchProfile(session.user.id, session.user.email)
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
  }, [fetchProfile, setLoading, setProfile, setUser, signOut, supabase.auth])

  return null
}

/**
 * AuthProvider — wraps protected pages.
 * Initializes auth state from current Supabase session and
 * subscribes to live auth changes (login/logout/token refresh).
 *
 * Usage: wrap (dashboard)/layout.tsx with this component.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthInitializer />
      {children}
    </>
  )
}
