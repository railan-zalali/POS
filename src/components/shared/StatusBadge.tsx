import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  className?: string
}

interface StatusConfig {
  label: string
  className: string
}

const STATUS_MAP: Record<string, StatusConfig> = {
  // Green — positive / completed states
  active: {
    label: 'Aktif',
    className: 'bg-green-100 text-green-700',
  },
  aktif: {
    label: 'Aktif',
    className: 'bg-green-100 text-green-700',
  },
  completed: {
    label: 'Selesai',
    className: 'bg-green-100 text-green-700',
  },
  fully_received: {
    label: 'Diterima Penuh',
    className: 'bg-green-100 text-green-700',
  },

  // Gray — inactive / cancelled states
  inactive: {
    label: 'Tidak Aktif',
    className: 'bg-gray-100 text-gray-600',
  },
  'non-aktif': {
    label: 'Tidak Aktif',
    className: 'bg-gray-100 text-gray-600',
  },
  suspended: {
    label: 'Ditangguhkan',
    className: 'bg-amber-100 text-amber-700',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-gray-100 text-gray-600',
  },

  // Yellow — pending / draft states
  draft: {
    label: 'Draft',
    className: 'bg-yellow-100 text-yellow-700',
  },
  pending: {
    label: 'Menunggu',
    className: 'bg-yellow-100 text-yellow-700',
  },

  // Blue — partial states
  partial: {
    label: 'Parsial',
    className: 'bg-blue-100 text-blue-700',
  },
  partial_received: {
    label: 'Parsial Diterima',
    className: 'bg-blue-100 text-blue-700',
  },

  // Purple — submitted states
  submitted: {
    label: 'Diajukan',
    className: 'bg-purple-100 text-purple-700',
  },

  // Red — exhausted / critical states
  exhausted: {
    label: 'Habis',
    className: 'bg-red-100 text-red-700',
  },
}

function toFriendlyLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toLowerCase()
  const config = STATUS_MAP[normalized] ?? {
    label: toFriendlyLabel(status),
    className: 'bg-gray-100 text-gray-600',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  )
}
