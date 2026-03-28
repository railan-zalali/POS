'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Ban,
  ClipboardCheck,
  Download,
  Pencil,
  Printer,
  RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog, PageHeader, StatusBadge } from '@/components/shared'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePurchases, type PurchaseOrderWithItems } from '@/hooks/usePurchases'
import { usePermissions } from '@/hooks/usePermissions'
import { useSettings } from '@/hooks/useSettings'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { POTemplate } from '@/lib/pdf/POTemplate'
import { buildPurchaseOrderPdfData } from '@/lib/pdf/purchaseDocuments'
import { downloadPdfDocument } from '@/lib/pdf/download'

function formatQuantity(value: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value)
}

export function PurchaseOrderDetail() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { getPurchaseOrder, cancelPurchaseOrder, isLoading } = usePurchases()
  const { canCancel, canEdit } = usePermissions()
  const { storeName, storeAddress, storePhone } = useSettings()

  const poId = useMemo(() => {
    const raw = params?.id
    if (Array.isArray(raw)) return raw[0] ?? ''
    return raw ?? ''
  }, [params?.id])

  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrderWithItems | null>(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const loadPurchaseOrder = useCallback(async () => {
    if (!poId) return

    setPageLoading(true)
    setPageError(null)

    try {
      const data = await getPurchaseOrder(poId)
      if (!data) {
        setPurchaseOrder(null)
        setPageError('Purchase order tidak ditemukan atau Anda tidak memiliki akses.')
        return
      }

      setPurchaseOrder(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat detail purchase order'
      setPageError(message)
      setPurchaseOrder(null)
    } finally {
      setPageLoading(false)
    }
  }, [getPurchaseOrder, poId])

  useEffect(() => {
    void loadPurchaseOrder()
  }, [loadPurchaseOrder])

  const summary = useMemo(() => {
    if (!purchaseOrder) return null

    const totalOrdered = purchaseOrder.purchase_order_items.reduce(
      (sum, item) => sum + (item.quantity_ordered ?? 0),
      0,
    )
    const totalReceived = purchaseOrder.purchase_order_items.reduce(
      (sum, item) => sum + (item.quantity_received ?? 0),
      0,
    )

    return {
      totalOrdered,
      totalReceived,
      outstanding: Math.max(totalOrdered - totalReceived, 0),
      itemCount: purchaseOrder.purchase_order_items.length,
    }
  }, [purchaseOrder])

  const handleCancel = async () => {
    if (!purchaseOrder) return

    setCanceling(true)
    const success = await cancelPurchaseOrder(purchaseOrder.id)
    setCanceling(false)

    if (success) {
      toast.success(`PO ${purchaseOrder.po_number} berhasil dibatalkan`)
      setCancelOpen(false)
      await loadPurchaseOrder()
      return
    }

    toast.error('Gagal membatalkan PO. Periksa status atau koneksi.')
  }

  const canCreateGRN = purchaseOrder && purchaseOrder.status !== 'cancelled'
  const canEditPO =
    purchaseOrder &&
    purchaseOrder.status === 'draft' &&
    canEdit('purchases')
  const canCancelPO =
    purchaseOrder &&
    purchaseOrder.status !== 'fully_received' &&
    purchaseOrder.status !== 'cancelled' &&
    canCancel('purchases')
  const pdfData = useMemo(() => {
    if (!purchaseOrder) return null

    return buildPurchaseOrderPdfData(purchaseOrder, {
      name: storeName,
      address: storeAddress,
      phone: storePhone,
    })
  }, [purchaseOrder, storeAddress, storeName, storePhone])

  const handleDownloadPdf = async () => {
    if (!purchaseOrder || !pdfData) return

    setDownloadingPdf(true)
    try {
      await downloadPdfDocument(
        <POTemplate data={pdfData} />,
        `${purchaseOrder.po_number}.pdf`,
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat PDF PO'
      toast.error(message)
    } finally {
      setDownloadingPdf(false)
    }
  }

  if (pageLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-80 rounded-xl bg-muted animate-pulse" />
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
        </div>
        <div className="h-[520px] rounded-2xl bg-muted animate-pulse" />
      </div>
    )
  }

  if (pageError) {
    return (
      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle>Detail Purchase Order</CardTitle>
          <CardDescription>Terjadi masalah saat memuat purchase order ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            {pageError}
          </div>
          <Button asChild variant="outline">
            <Link href="/purchases/orders">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke daftar
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!purchaseOrder) return null

  return (
    <div className="space-y-6">
      <PageHeader
        title={purchaseOrder.po_number}
        description={`Supplier: ${purchaseOrder.supplier_name ?? '-'} | Tanggal: ${formatDate(purchaseOrder.order_date)}`}
        backHref="/purchases/orders"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={downloadingPdf}>
              <Download className="mr-2 h-4 w-4" />
              {downloadingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF'}
            </Button>
            {canEditPO && (
              <Button
                variant="outline"
                onClick={() => router.push(`/purchases/orders/${purchaseOrder.id}/edit`)}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit Draft
              </Button>
            )}
            {canCreateGRN && (
              <Button
                variant="outline"
                onClick={() => router.push(`/purchases/receipts/new?po=${purchaseOrder.id}`)}
              >
                <ClipboardCheck className="mr-2 h-4 w-4" />
                Terima Barang
              </Button>
            )}
            {canCancelPO && (
              <Button variant="destructive" onClick={() => setCancelOpen(true)}>
                <Ban className="mr-2 h-4 w-4" />
                Batalkan
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total PO</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(purchaseOrder.total_amount ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle className="text-2xl">
              <StatusBadge status={purchaseOrder.status ?? 'draft'} />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Qty dipesan</CardDescription>
            <CardTitle className="text-2xl">{formatQuantity(summary?.totalOrdered ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Qty diterima</CardDescription>
            <CardTitle className="text-2xl">{formatQuantity(summary?.totalReceived ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Item Purchase Order</CardTitle>
            <CardDescription>Rincian produk yang dipesan dan progres penerimaannya.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-hidden rounded-b-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Produk</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-right">Qty PO</TableHead>
                    <TableHead className="text-right">Qty Terima</TableHead>
                    <TableHead className="text-right">Sisa</TableHead>
                    <TableHead className="text-right">Harga</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchaseOrder.purchase_order_items.map((item) => {
                    const received = item.quantity_received ?? 0
                    const remaining = Math.max((item.quantity_ordered ?? 0) - received, 0)

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="align-top">
                          <div className="space-y-1">
                            <p className="font-medium">{item.product_name ?? '-'}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {item.product_code ?? '-'}
                            </p>
                            {item.notes && (
                              <p className="text-xs text-muted-foreground">{item.notes}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="align-top">{item.unit_name ?? '-'}</TableCell>
                        <TableCell className="align-top text-right tabular-nums">
                          {formatQuantity(item.quantity_ordered ?? 0)}
                        </TableCell>
                        <TableCell className="align-top text-right tabular-nums">
                          {formatQuantity(received)}
                        </TableCell>
                        <TableCell className="align-top text-right tabular-nums">
                          {formatQuantity(remaining)}
                        </TableCell>
                        <TableCell className="align-top text-right tabular-nums">
                          {formatCurrency(item.unit_price ?? 0)}
                        </TableCell>
                        <TableCell className="align-top text-right font-semibold tabular-nums">
                          {formatCurrency(item.subtotal ?? 0)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Ringkasan</CardTitle>
              <CardDescription>Progres penerimaan dari PO ini.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Supplier</p>
                  <p className="mt-1 font-semibold">{purchaseOrder.supplier_name ?? '-'}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Tanggal harap datang</p>
                  <p className="mt-1 font-semibold">
                    {formatDate(purchaseOrder.expected_delivery_date)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Outstanding</p>
                  <p className="mt-1 font-semibold">
                    {formatQuantity(summary?.outstanding ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Jumlah item</p>
                  <p className="mt-1 font-semibold">{summary?.itemCount ?? 0}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm text-primary">
                {(summary?.outstanding ?? 0) > 0
                  ? 'PO ini masih memiliki item yang belum diterima sepenuhnya.'
                  : 'Semua item sudah diterima penuh.'}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <RefreshCw className={cn('h-5 w-5 text-primary', isLoading && 'animate-spin')} />
                <div>
                  <p className="font-medium">Update Status</p>
                  <p className="text-sm text-muted-foreground">
                    Setelah GRN dibuat, status PO akan berubah otomatis.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={(open) => !open && setCancelOpen(false)}
        title="Batalkan Purchase Order"
        description={`Apakah Anda yakin ingin membatalkan PO ${purchaseOrder.po_number}?`}
        confirmLabel="Batalkan"
        variant="destructive"
        isLoading={canceling}
        onConfirm={handleCancel}
      />
    </div>
  )
}
