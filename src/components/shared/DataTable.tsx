'use client'

import { useDeferredValue, useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  flexRender,
} from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  ChevronDown,
  Search,
  Inbox,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { TableSkeleton } from './LoadingSkeleton'
import { EmptyState } from './EmptyState'

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  showSearch?: boolean
  searchPlaceholder?: string
  searchColumn?: string
  onRowClick?: (row: TData) => void
  pageSize?: number
  showPagination?: boolean
  className?: string
  emptyStateTitle?: string
  emptyStateDescription?: string
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  showSearch = true,
  searchPlaceholder = 'Cari...',
  searchColumn,
  onRowClick,
  pageSize = 10,
  showPagination = true,
  className,
  emptyStateTitle = 'Tidak ada data',
  emptyStateDescription = 'Belum ada data yang tersedia.',
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const deferredGlobalFilter = useDeferredValue(globalFilter)

  // TanStack Table returns functions that the React Hooks linter flags as incompatible.
  // This table instance is intentionally created per render to keep the data grid reactive.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter: deferredGlobalFilter,
    },
    initialState: {
      pagination: {
        pageSize,
      },
    },
  })

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const handleSearch = (value: string) => {
    if (searchColumn) {
      table.getColumn(searchColumn)?.setFilterValue(value)
    } else {
      setGlobalFilter(value)
    }
  }

  const searchValue = searchColumn
    ? ((table.getColumn(searchColumn)?.getFilterValue() as string) ?? '')
    : globalFilter

  const { pageIndex, pageSize: currentPageSize } = table.getState().pagination
  const totalFiltered = table.getFilteredRowModel().rows.length
  const rangeStart = totalFiltered === 0 ? 0 : pageIndex * currentPageSize + 1
  const rangeEnd = Math.min((pageIndex + 1) * currentPageSize, totalFiltered)

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search bar */}
      {showSearch && (
        <div className="relative w-full max-w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* Table container */}
      <div className="rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={pageSize} columns={columns.length} />
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="bg-muted/30 hover:bg-muted/30">
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sortDir = header.column.getIsSorted()

                    return (
                      <TableHead
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sortDir === 'asc'
                            ? 'ascending'
                            : sortDir === 'desc'
                              ? 'descending'
                              : 'none'
                        }
                        className="whitespace-nowrap"
                      >
                        {header.isPlaceholder ? null : (
                          <button
                            type="button"
                            className={cn(
                              'flex items-center gap-1 rounded-md px-1 py-0.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                              canSort &&
                                'cursor-pointer select-none hover:text-foreground'
                            )}
                            onClick={
                              canSort
                                ? header.column.getToggleSortingHandler()
                                : undefined
                            }
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}

                            {canSort && (
                              <span className="ml-0.5 text-muted-foreground">
                                {sortDir === 'asc' ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : sortDir === 'desc' ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                                )}
                              </span>
                            )}
                          </button>
                        )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {table.getRowModel().rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={columns.length}
                    className="h-64 p-0 text-center"
                  >
                    <EmptyState
                      icon={Inbox}
                      title={emptyStateTitle}
                      description={emptyStateDescription}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? 'selected' : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    role={onRowClick ? 'button' : undefined}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.key !== 'Enter' && event.key !== ' ') return
                            event.preventDefault()
                            onRowClick(row.original)
                          }
                        : undefined
                    }
                    className={cn(
                      onRowClick &&
                        'cursor-pointer hover:bg-primary/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination footer */}
      {showPagination && !isLoading && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {totalFiltered === 0 ? (
              'Tidak ada data'
            ) : (
              <>
                Menampilkan{' '}
                <span className="font-medium text-foreground">{rangeStart}</span>
                {' – '}
                <span className="font-medium text-foreground">{rangeEnd}</span>{' '}
                dari{' '}
                <span className="font-medium text-foreground">{totalFiltered}</span>{' '}
                data
              </>
            )}
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </Button>

            {/* Page number pill */}
            <span className="flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-border bg-muted/40 px-2.5 text-xs font-medium tabular-nums">
              {pageIndex + 1} / {table.getPageCount() || 1}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="gap-1"
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
