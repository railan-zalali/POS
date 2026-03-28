'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, Plus, Search, Printer, Ban } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ConfirmDialog, PageHeader, StatusBadge } from '@/components/shared'
import { usePurchases, type PurchaseOrder } from '@/hooks/usePurchases'
import { useSuppliers } from '@/hooks/useSuppliers'
import { usePermissions } from '@/hooks/usePermissions'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

type StatusFilter = '' | 'draft' | 'submitted' | 'partial_received' | 'fully_received' | 'cancelled'

export function PurchaseOrderList() {
  const router = useRouter()
  const { purchaseOrders, totalCount, isLoading, error, fetchPurchaseOrders, cancelPurchaseOrder } =
    usePurchases()
  const { activeSuppliers } = useSuppliers()
  const { canCreate, canCancel } = usePermissions()

  const [search, setSearch] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [status, setStatus] = useState<StatusFilter>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [canceling, setCanceling] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<PurchaseOrder | null>(null)

  useEffect(() => {
    void fetchPurchaseOrders({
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
  }, [fetchPurchaseOrders, supplierId, status, fromDate, toDate])

  useEffect(() => {
    if (error) {
      toast.error(error)
    }
  }, [error])

  const filteredPOs = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return purchaseOrders

    return purchaseOrders.filter((po) =>
      [
        po.po_number,
        po.supplier_name ?? '',
        po.status ?? '',
        po.notes ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  }, [purchaseOrders, search])

  const handleCancel = async () => {
    if (!cancelTarget) return
    setCanceling(true)
    const success = await cancelPurchaseOrder(cancelTarget.id)
    setCanceling(false)

    if (success) {
      toast.success(`PO ${cancelTarget.po_number} berhasil dibatalkan`)
      setCancelTarget(null)
      await fetchPurchaseOrders({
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
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Order"
        description="Kelola pesanan pembelian, status penerimaan, dan cetak dokumen PO."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => fetchPurchaseOrders()}>
              <RefreshCw className={cn('mr-2 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            {canCreate('purchases') && (
              <Button onClick={() => router.push('/purchases/orders/new')}>
                <Plus className="mr-2 h-4 w-4" />
                Buat PO
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total PO</CardDescription>
            <CardTitle className="text-2xl">{totalCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Draft</CardDescription>
            <CardTitle className="text-2xl">{purchaseOrders.filter((po) => po.status === 'draft').length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Parsial</CardDescription>
            <CardTitle className="text-2xl">{purchaseOrders.filter((po) => po.status === 'partial_received').length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Selesai</CardDescription>
            <CardTitle className="text-2xl">{purchaseOrders.filter((po) => po.status === 'fully_received').length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/70">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Filter PO</CardTitle>
              <CardDescription>
                Cari berdasarkan nomor PO atau supplier, lalu filter status dan tanggal.
              </CardDescription>
            </div>
            <Badge variant="outline" className="w-fit rounded-full px-3 py-1">
              {filteredPOs.length} dari {totalCount}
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
                placeholder="Cari nomor PO, supplier, catatan..."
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
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Diajukan</SelectItem>
                <SelectItem value="partial_received">Parsial</SelectItem>
                <SelectItem value="fully_received">Diterima penuh</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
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
                  <TableHead>Nomor PO</TableHead>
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
                    <TableCell colSpan={6} className="h-40 text-center text-muted-foreground">
                      <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" />
                      Memuat purchase order...
                    </TableCell>
                  </TableRow>
                ) : filteredPOs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground">
                      Belum ada purchase order yang cocok dengan filter saat ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPOs.map((po) => (
                    <TableRow
                      key={po.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/purchases/orders/${po.id}`)}
                    >
                      <TableCell className="font-semibold">{po.po_number}</TableCell>
                      <TableCell>{po.supplier_name ?? '-'}</TableCell>
                      <TableCell>{formatDate(po.order_date)}</TableCell>
                      <TableCell>
                        <StatusBadge status={po.status ?? 'draft'} />
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(po.total_amount ?? 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(event) => {
                              event.stopPropagation()
                              window.print()
                            }}
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                          {canCancel('purchases') && po.status !== 'fully_received' && po.status !== 'cancelled' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={(event) => {
                                event.stopPropagation()
                                setCancelTarget(po)
                              }}
                            >
                              <Ban className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Batalkan Purchase Order"
        description={`Apakah Anda yakin ingin membatalkan PO ${cancelTarget?.po_number ?? ''}?`}
        confirmLabel="Batalkan"
        variant="destructive"
        isLoading={canceling}
        onConfirm={handleCancel}
      />
    </div>
  )
}
