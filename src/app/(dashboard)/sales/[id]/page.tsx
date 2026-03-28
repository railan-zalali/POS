'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Ban,
  Printer,
  RefreshCw,
  ReceiptText,
  ShieldAlert,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useSales, type SaleTransactionWithDetails } from '@/hooks/useSales'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils'

function getStatusLabel(status?: string | null) {
  switch (status) {
    case 'completed':
      return 'Selesai'
    case 'cancelled':
      return 'Dibatalkan'
    case 'partial':
      return 'Parsial'
    case 'draft':
      return 'Draft'
    default:
      return 'Unknown'
  }
}

function getStatusClass(status?: string | null) {
  switch (status) {
    case 'completed':
      return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case 'cancelled':
      return 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case 'partial':
      return 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case 'draft':
      return 'border-slate-500/20 bg-slate-500/10 text-slate-700 dark:text-slate-300'
    default:
      return 'border-border bg-muted text-muted-foreground'
  }
}

function getPaymentLabel(method?: string | null) {
  switch (method) {
    case 'cash':
      return 'Tunai'
    case 'transfer':
      return 'Transfer'
    case 'credit':
      return 'Kredit'
    case 'split':
      return 'Split'
    default:
      return method ?? '-'
  }
}

function getPaymentClass(method?: string | null) {
  switch (method) {
    case 'cash':
      return 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300'
    case 'transfer':
      return 'border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-300'
    case 'credit':
      return 'border-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-300'
    case 'split':
      return 'border-fuchsia-500/20 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300'
    default:
      return 'border-border bg-muted text-muted-foreground'
  }
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 3,
  }).format(value)
}

export default function SalesDetailPage() {
  const params = useParams<{ id: string }>()
  const { getSale, cancelSale, isLoading } = useSales()

  const saleId = useMemo(() => {
    const raw = params?.id
    if (Array.isArray(raw)) return raw[0] ?? ''
    return raw ?? ''
  }, [params?.id])

  const [sale, setSale] = useState<SaleTransactionWithDetails | null>(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelMessage, setCancelMessage] = useState<string | null>(null)

  const loadSale = useCallback(async () => {
    if (!saleId) return

    setPageLoading(true)
    setPageError(null)

    try {
      const data = await getSale(saleId)
      if (!data) {
        setSale(null)
        setPageError('Transaksi tidak ditemukan atau Anda tidak memiliki akses.')
        return
      }

      setSale(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat detail transaksi'
      setPageError(message)
      setSale(null)
    } finally {
      setPageLoading(false)
    }
  }, [getSale, saleId])

  useEffect(() => {
    loadSale()
  }, [loadSale])

  const summary = useMemo(() => {
    if (!sale) return null

    const totalItems = sale.sales_transaction_items.reduce(
      (sum, item) => sum + (item.quantity ?? 0),
      0,
    )

    const totalBatchAllocations = sale.sales_transaction_items.reduce(
      (sum, item) => sum + item.sales_item_batches.reduce((itemSum, batch) => itemSum + (batch.quantity_taken ?? 0), 0),
      0,
    )

    return {
      totalItems,
      totalBatchAllocations,
      itemCount: sale.sales_transaction_items.length,
    }
  }, [sale])

  const handleCancelSale = async () => {
    if (!saleId) return

    const success = await cancelSale(saleId, cancelReason.trim() || 'Dibatalkan dari detail transaksi')
    if (success) {
      setCancelMessage('Transaksi berhasil dibatalkan.')
      setCancelOpen(false)
      setCancelReason('')
      await loadSale()
      return
    }

    setCancelMessage('Gagal membatalkan transaksi. Silakan cek detail error di hook penjualan.')
  }

  const isCancelDisabled = !sale || sale.status === 'cancelled' || isLoading

  if (pageLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-72 rounded-xl bg-muted animate-pulse" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-32 rounded-2xl bg-muted animate-pulse lg:col-span-2" />
          <div className="h-32 rounded-2xl bg-muted animate-pulse" />
        </div>
        <div className="h-96 rounded-2xl bg-muted animate-pulse" />
      </div>
    )
  }

  if (pageError) {
    return (
      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle>Detail transaksi</CardTitle>
          <CardDescription>Terjadi masalah saat memuat transaksi ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            {pageError}
          </div>
          <Button asChild variant="outline">
            <Link href="/sales">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke riwayat
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!sale) return null

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-background via-background to-muted/30 p-6 shadow-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(244,63,94,0.12),transparent_28%)]" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Button asChild variant="outline" size="sm" className="w-fit gap-2">
              <Link href="/sales">
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </Link>
            </Button>
            <div className="space-y-2">
              <Badge variant="outline" className={cn('w-fit gap-1.5 rounded-full px-3 py-1', getStatusClass(sale.status))}>
                <ReceiptText className="h-3.5 w-3.5" />
                {getStatusLabel(sale.status)}
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {sale.invoice_number}
              </h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                {formatDateTime(sale.transaction_date)} · {sale.customer_name ?? 'Walk-in customer'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="gap-2" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => {
                setCancelMessage(null)
                setCancelOpen(true)
              }}
              disabled={isCancelDisabled}
            >
              <Ban className="h-4 w-4" />
              Batalkan
            </Button>
          </div>
        </div>
      </div>

      {cancelMessage && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
          {cancelMessage}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total transaksi</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(sale.total_amount ?? 0)}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Setelah diskon dan pajak.
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Metode pembayaran</CardDescription>
            <CardTitle className="text-2xl">{getPaymentLabel(sale.payment_method)}</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="outline" className={cn('w-fit capitalize', getPaymentClass(sale.payment_method))}>
              {sale.payment_method}
            </Badge>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Kasir</CardDescription>
            <CardTitle className="text-lg break-all">{sale.cashier_id}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            ID user kasir yang memproses transaksi.
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Item</CardDescription>
              <CardTitle className="text-2xl">{summary?.itemCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {formatQuantity(summary?.totalItems ?? 0)} kuantitas terjual
            <br />
            {formatQuantity(summary?.totalBatchAllocations ?? 0)} unit batch teralokasi
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.9fr)]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Item transaksi</CardTitle>
            <CardDescription>Rincian barang yang dijual di invoice ini.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-hidden rounded-b-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Produk</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Harga</TableHead>
                    <TableHead className="text-right">Diskon</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sale.sales_transaction_items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="align-top">
                        <div className="space-y-1">
                          <p className="font-medium text-foreground">{item.product_name ?? '-'}</p>
                          <p className="text-xs text-muted-foreground font-mono">{item.product_code ?? '-'}</p>
                          {item.sales_item_batches.length > 0 && (
                            <div className="space-y-1 pt-1 text-xs text-muted-foreground">
                              <p className="font-medium text-foreground">Alokasi batch</p>
                              {item.sales_item_batches.map((batch) => (
                                <p key={batch.id}>
                                  {batch.batch_id}: {formatQuantity(batch.quantity_taken)}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="align-top">{item.unit_name ?? '-'}</TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatQuantity(item.quantity)}
                      </TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatCurrency(item.unit_price)}
                      </TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatCurrency(item.discount_amount ?? 0)}
                        {item.discount_percent ? (
                          <span className="ml-1 text-xs text-muted-foreground">
                            ({item.discount_percent}%)
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top text-right font-semibold tabular-nums">
                        {formatCurrency(item.subtotal)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Ringkasan pembayaran</CardTitle>
              <CardDescription>Informasi pembayaran dan status akhir.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1 rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Subtotal</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(sale.subtotal ?? 0)}</p>
                </div>
                <div className="space-y-1 rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Diskon</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(sale.discount_amount ?? 0)}</p>
                </div>
                <div className="space-y-1 rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Pajak</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(sale.tax_amount ?? 0)}</p>
                </div>
                <div className="space-y-1 rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs font-medium text-muted-foreground">Grand total</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(sale.total_amount ?? 0)}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Dibayar</span>
                  <span className="font-medium tabular-nums">{formatCurrency(sale.amount_paid ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Kembalian</span>
                  <span className="font-medium tabular-nums">{formatCurrency(sale.change_amount ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">DP</span>
                  <span className="font-medium tabular-nums">{formatCurrency(sale.dp_amount ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Piutang</span>
                  <span className="font-medium tabular-nums">{formatCurrency(sale.credit_amount ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Referensi</span>
                  <span className="font-medium break-all text-right">{sale.payment_reference ?? '-'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Metadata transaksi</CardTitle>
              <CardDescription>Informasi pelanggan, tanggal, dan catatan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Pelanggan</p>
                <p className="font-medium">{sale.customer_name ?? 'Walk-in customer'}</p>
                {sale.customer_id && (
                  <p className="font-mono text-xs text-muted-foreground">{sale.customer_id}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Tanggal transaksi</p>
                <p className="font-medium">{formatDateTime(sale.transaction_date)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Catatan</p>
                <p className="whitespace-pre-line text-sm text-foreground">
                  {sale.notes ?? 'Tidak ada catatan.'}
                </p>
              </div>
            </CardContent>
          </Card>

          {sale.sale_payment_details.length > 0 && (
            <Card className="border-border/70 shadow-sm">
              <CardHeader className="border-b border-border/70">
                <CardTitle>Detail split payment</CardTitle>
                <CardDescription>Rincian pembayaran jika transaksi dibagi beberapa metode.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-6">
                {sale.sale_payment_details.map((payment, index) => (
                  <div
                    key={payment.id}
                    className="rounded-2xl border border-border bg-muted/20 p-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium">
                          {index + 1}. {getPaymentLabel(payment.payment_method)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.reference ?? 'Tanpa referensi'}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">
                        {formatCurrency(payment.amount ?? 0)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-500" />
              Batalkan transaksi
            </DialogTitle>
            <DialogDescription>
              Tindakan ini akan mengembalikan stok dan menandai transaksi sebagai dibatalkan.
              Pastikan alasan pembatalan diisi dengan jelas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label className="text-sm font-medium">Alasan pembatalan</label>
            <Textarea
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              placeholder="Contoh: salah input barang / pembayaran dibatalkan pelanggan"
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              onClick={handleCancelSale}
              disabled={isLoading}
            >
              {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
              Konfirmasi pembatalan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
