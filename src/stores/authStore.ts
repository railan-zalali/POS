'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@supabase/supabase-js'
import type { UserProfile } from '@/types/app'

interface AuthState {
  user: User | null
  profile: UserProfile | null
  isLoading: boolean
  setUser: (user: User | null) => void
  setProfile: (profile: UserProfile | null) => void
  setLoading: (loading: boolean) => void
  hasPermission: (module: string, action: string) => boolean
  hasRole: (role: string) => boolean
  signOut: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isLoading: true,

      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),
      setLoading: (isLoading) => set({ isLoading }),

      hasPermission: (module: string, action: string) => {
        const { profile } = get()
        if (!profile) return false
        if (profile.roles.includes('admin')) return true
        return profile.permissions.includes(`${module}.${action}`)
      },

      hasRole: (role: string) => {
        const { profile } = get()
        if (!profile) return false
        return profile.roles.includes(role)
      },

      signOut: () => set({ user: null, profile: null }),
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({
        profile: state.profile,
      }),
    }
  )
)
