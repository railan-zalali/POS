'use client'

import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardCheck, Download, Plus, RefreshCw, Search } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, PageHeader, StatusBadge } from '@/components/shared'
import { usePermissions } from '@/hooks/usePermissions'
import { useStockOpname, type StockOpnameWithItems } from '@/hooks/useStockOpname'
import { downloadCsv } from '@/lib/utils/export'
import { formatDateShort } from '@/lib/utils/date'
import { cn } from '@/lib/utils'

type StatusFilter = '' | 'approved' | 'draft' | 'submitted' | 'cancelled' | 'partial'

function getNetDifference(opname: StockOpnameWithItems): number {
  return opname.stock_opname_items.reduce(
    (sum, item) => sum + (Number(item.actual_stock ?? 0) - Number(item.system_stock ?? 0)),
    0,
  )
}

function getItemCount(opname: StockOpnameWithItems): number {
  return opname.stock_opname_items.length
}

function renderStatus(status: string | null | undefined) {
  if (status === 'approved') {
    return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Disetujui</Badge>
  }
  return <StatusBadge status={status ?? 'draft'} />
}

export function StockOpnameList() {
  const router = useRouter()
  const { can } = usePermissions()
  const { stockOpnames, totalCount, isLoading, error, fetchStockOpnames } = useStockOpname()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('')
  const deferredSearch = useDeferredValue(search)

  useEffect(() => {
    void fetchStockOpnames({ page: 1, pageSize: 50 })
  }, [fetchStockOpnames])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const filtered = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase()
    return stockOpnames.filter((opname) => {
      if (status && opname.status !== status) return false
      if (!term) return true
      return [
        opname.opname_number,
        opname.notes ?? '',
        opname.status ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [stockOpnames, deferredSearch, status])

  const summary = useMemo(() => {
    const totalSessions = filtered.length
    const approved = filtered.filter((opname) => opname.status === 'approved').length
    const totalSurplus = filtered.reduce((sum, opname) => {
      const diff = getNetDifference(opname)
      return sum + Math.max(0, diff)
    }, 0)
    const totalDeficit = filtered.reduce((sum, opname) => {
      const diff = getNetDifference(opname)
      return sum + Math.abs(Math.min(0, diff))
    }, 0)

    return { totalSessions, approved, totalSurplus, totalDeficit }
  }, [filtered])

  const exportCsv = () => {
    downloadCsv(
      'stock-opname.csv',
      ['Nomor', 'Tanggal', 'Status', 'Jumlah Item', 'Selisih Bersih', 'Catatan'],
      filtered.map((opname) => [
        opname.opname_number,
        opname.opname_date,
        opname.status ?? '-',
        getItemCount(opname),
        getNetDifference(opname),
        opname.notes ?? '',
      ]),
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stok Opname"
        description="Kelola sesi penghitungan stok fisik dan riwayat penyesuaian."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => fetchStockOpnames({ page: 1, pageSize: 50 })}>
              <RefreshCw className={cn('mr-2 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
            {can('stock', 'opname') && (
              <Button onClick={() => router.push('/stock/opname/new')}>
                <Plus className="mr-2 h-4 w-4" />
                Buat Sesi
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total sesi</CardDescription>
            <CardTitle className="text-2xl">{summary.totalSessions}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Disetujui</CardDescription>
            <CardTitle className="text-2xl">{summary.approved}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Surplus</CardDescription>
            <CardTitle className="text-2xl">{summary.totalSurplus.toFixed(0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Defisit</CardDescription>
            <CardTitle className="text-2xl">{summary.totalDeficit.toFixed(0)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/70">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Riwayat Opname</CardTitle>
              <CardDescription>Cari nomor opname atau filter status sesi.</CardDescription>
            </div>
            <Badge variant="outline" className="w-fit rounded-full px-3 py-1">
              {filtered.length} dari {totalCount}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,0.8fr)]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nomor opname, catatan, atau status..."
                className="pl-9"
              />
            </div>
            <Select value={status || 'all'} onValueChange={(value) => setStatus(value === 'all' ? '' : (value as StatusFilter))}>
              <SelectTrigger>
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="approved">Disetujui</SelectItem>
                <SelectItem value="submitted">Diajukan</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
                <SelectItem value="partial">Parsial</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Belum ada opname yang cocok"
              description="Sesuaikan filter atau buat sesi opname baru untuk mulai mencatat stok fisik."
              action={
                can('stock', 'opname')
                  ? {
                      label: 'Buat Sesi Opname',
                      onClick: () => router.push('/stock/opname/new'),
                    }
                  : undefined
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Nomor</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Selisih</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((opname) => {
                    const diff = getNetDifference(opname)
                    return (
                      <TableRow
                        key={opname.id}
                        className="cursor-pointer"
                        role="link"
                        tabIndex={0}
                        aria-label={`Buka detail opname ${opname.opname_number}`}
                        onClick={() => router.push(`/stock/opname/${opname.id}`)}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter' && event.key !== ' ') return
                          event.preventDefault()
                          router.push(`/stock/opname/${opname.id}`)
                        }}
                      >
                        <TableCell className="font-medium">{opname.opname_number}</TableCell>
                        <TableCell>{formatDateShort(opname.opname_date)}</TableCell>
                        <TableCell>{renderStatus(opname.status)}</TableCell>
                        <TableCell>{getItemCount(opname)}</TableCell>
                        <TableCell className={cn('text-right font-medium', diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                          {diff > 0 ? '+' : ''}
                          {diff.toFixed(0)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={(event) => { event.stopPropagation(); router.push(`/stock/opname/${opname.id}`) }}>
                            Detail
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
