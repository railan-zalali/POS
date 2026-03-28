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
  const hasActiveSearch = Boolean(search?.value && search.value.length > 0)
  const hasActiveFilters = filters?.some(
    (f) => f.value !== '' && f.value !== 'all',
  )
  const isFiltering = hasActiveSearch || hasActiveFilters

  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center', className)}>
      {search && (
        <div className="relative w-full min-w-0 flex-1 sm:max-w-xs">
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

      {filters?.map((filter) => (
        <Select
          key={filter.key}
          value={filter.value === '' ? 'all' : filter.value}
          onValueChange={(selected) =>
            filter.onChange(selected === 'all' ? '' : selected)
          }
        >
          <SelectTrigger className="w-full shrink-0 sm:w-[160px]">
            <SelectValue placeholder={`Semua ${filter.label}`} />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">Semua {filter.label}</SelectItem>

            {filter.options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}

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

      {actions && (
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">{actions}</div>
      )}
    </div>
  )
}
