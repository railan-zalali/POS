'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FilePlus2, PackageCheck, Plus, RefreshCw, Search } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PageHeader, StatusBadge } from '@/components/shared'
import { useGRN } from '@/hooks/useGRN'
import { usePermissions } from '@/hooks/usePermissions'
import { useSuppliers } from '@/hooks/useSuppliers'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

type StatusFilter = '' | 'partial' | 'complete'

export function GRNList() {
  const router = useRouter()
  const { grnList, totalCount, isLoading, error, fetchGRNs } = useGRN()
  const { activeSuppliers } = useSuppliers()
  const { canCreate } = usePermissions()

  const [search, setSearch] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [status, setStatus] = useState<StatusFilter>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  useEffect(() => {
    void fetchGRNs({
      supplierId: supplierId || undefined,
      status: status || undefined,
      dateRange:
        fromDate || toDate
          ? {
              from: fromDate ? new Date(`${fromDate}T00:00:00`) : new Date(`${toDate}T00:00:00`),
              to: toDate ? new Date(`${toDate}T23:59:59`) : new Date(`${fromDate}T23:59:59`),
            }
          : undefined,
    })
  }, [fetchGRNs, supplierId, status, fromDate, toDate])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const filteredGRNs = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return grnList

    return grnList.filter((grn) =>
      [
        grn.grn_number,
        grn.po_number ?? '',
        grn.supplier_name ?? '',
        grn.notes ?? '',
        grn.status ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  }, [grnList, search])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penerimaan Barang"
        description="Catat GRN, pantau parsial/complete, dan lihat histori batch masuk."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => fetchGRNs()}>
              <RefreshCw className={cn('mr-2 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            {canCreate('purchases') && (
              <Button onClick={() => router.push('/purchases/receipts/new')}>
                <Plus className="mr-2 h-4 w-4" />
                Buat GRN
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total GRN</CardDescription>
            <CardTitle className="text-2xl">{totalCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Complete</CardDescription>
            <CardTitle className="text-2xl">{grnList.filter((grn) => grn.status === 'complete').length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Partial</CardDescription>
            <CardTitle className="text-2xl">{grnList.filter((grn) => grn.status === 'partial').length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/70">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Filter GRN</CardTitle>
              <CardDescription>
                Gunakan filter untuk menelusuri penerimaan berdasarkan supplier dan status.
              </CardDescription>
            </div>
            <Badge variant="outline" className="w-fit rounded-full px-3 py-1">
              {filteredGRNs.length} dari {totalCount}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-5">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nomor GRN, PO, supplier..."
                className="pl-9"
              />
            </div>
            <Select value={supplierId || 'all'} onValueChange={(value) => setSupplierId(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua supplier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua supplier</SelectItem>
                {activeSuppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status || 'all'} onValueChange={(value) => setStatus(value === 'all' ? '' : (value as StatusFilter))}>
              <SelectTrigger>
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-3 xl:col-span-1">
              <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
              <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>No. GRN</TableHead>
                  <TableHead>PO</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                      <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" />
                      Memuat penerimaan barang...
                    </TableCell>
                  </TableRow>
                ) : filteredGRNs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                      Belum ada GRN yang cocok dengan filter saat ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGRNs.map((grn) => (
                    <TableRow
                      key={grn.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/purchases/receipts/${grn.id}`)}
                    >
                      <TableCell className="font-semibold">{grn.grn_number}</TableCell>
                      <TableCell>{grn.po_number ?? '-'}</TableCell>
                      <TableCell>{grn.supplier_name ?? '-'}</TableCell>
                      <TableCell>{formatDate(grn.received_date)}</TableCell>
                      <TableCell>
                        <StatusBadge status={grn.status ?? 'complete'} />
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(grn.total_amount ?? 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation()
                            router.push(`/purchases/receipts/${grn.id}`)
                          }}
                        >
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-sm">
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <PackageCheck className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium">Buat GRN dari Purchase Order</p>
              <p className="text-sm text-muted-foreground">
                Pilih PO yang belum fully received, lalu lanjutkan ke form penerimaan.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => router.push('/purchases/receipts/new')}>
            <FilePlus2 className="mr-2 h-4 w-4" />
            GRN Baru
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
