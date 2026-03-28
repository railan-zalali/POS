'use client'

import { useAuthStore } from '@/stores/authStore'

interface PermissionGateProps {
  module: string
  action: string
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function PermissionGate({
  module,
  action,
  children,
  fallback = null,
}: PermissionGateProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)

  if (!hasPermission(module, action)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
