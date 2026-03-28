'use client'

import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface FilterOption {
  value: string
  label: string
}

interface FilterConfig {
  key: string
  label: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
}

interface SearchConfig {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

interface FilterBarProps {
  search?: SearchConfig
  filters?: FilterConfig[]
  onClear?: () => void
  actions?: React.ReactNode
  className?: string
}

export function FilterBar({
  search,
  filters,
  onClear,
  actions,
  className,
}: FilterBarProps) {
  // Determine whether any filter is currently active
  const hasActiveSearch = Boolean(search?.value && search.value.length > 0)
  const hasActiveFilters = filters?.some(
    (f) => f.value !== '' && f.value !== 'all',
  )
  const isFiltering = hasActiveSearch || hasActiveFilters

  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {/* ── Search input ── */}
      {search && (
        <div className="relative min-w-[180px] flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={search.placeholder ?? 'Cari...'}
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* ── Select filters ── */}
      {filters?.map((filter) => (
        <Select
          key={filter.key}
          value={filter.value === '' ? 'all' : filter.value}
          onValueChange={(selected) =>
            filter.onChange(selected === 'all' ? '' : selected)
          }
        >
          <SelectTrigger className="w-[160px] shrink-0">
            <SelectValue placeholder={`Semua ${filter.label}`} />
          </SelectTrigger>

          <SelectContent>
            {/* "All" sentinel option */}
            <SelectItem value="all">Semua {filter.label}</SelectItem>

            {filter.options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}

      {/* ── Reset button — only rendered when something is active ── */}
      {isFiltering && onClear && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
          Reset Filter
        </Button>
      )}

      {/* ── Actions slot (export, tambah, dll) — pushed to the right ── */}
      {actions && (
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      )}
    </div>
  )
}
