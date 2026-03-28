'use client'

import { create } from 'zustand'

interface UIStore {
  sidebarCollapsed: boolean
  sidebarMobileOpen: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  setSidebarMobileOpen: (open: boolean) => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIStore>((set, get) => ({
  sidebarCollapsed: false,
  sidebarMobileOpen: false,

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setSidebarMobileOpen: (open) => set({ sidebarMobileOpen: open }),
  toggleSidebar: () =>
    set({ sidebarCollapsed: !get().sidebarCollapsed }),
}))
