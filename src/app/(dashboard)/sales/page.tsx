'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CircleDollarSign,
  Filter,
  ReceiptText,
  RefreshCw,
  Search,
  ShoppingCart,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuthStore } from '@/stores/authStore'
import { useCustomers } from '@/hooks/useCustomers'
import { useSales } from '@/hooks/useSales'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils'

type PaymentFilter = 'all' | 'cash' | 'transfer' | 'credit' | 'split'
type StatusFilter = 'all' | 'draft' | 'completed' | 'cancelled' | 'partial'

function useDebouncedValue<T>(value: T, delay = 250) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}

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

export default function SalesPage() {
  const { sales, isLoading, error, fetchSales } = useSales()
  const { activeCustomers } = useCustomers()
  const { profile } = useAuthStore()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [customerFilter, setCustomerFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [cashierFilter, setCashierFilter] = useState<'all' | 'mine'>('all')

  useEffect(() => {
    const filters = {
      pageSize: 200,
      ...(fromDate
        ? { dateRange: { from: new Date(`${fromDate}T00:00:00`), to: toDate ? new Date(`${toDate}T23:59:59`) : new Date(`${fromDate}T23:59:59`) } }
        : toDate
          ? { dateRange: { from: new Date(`${toDate}T00:00:00`), to: new Date(`${toDate}T23:59:59`) } }
          : {}),
      customerId: customerFilter !== 'all' ? customerFilter : undefined,
      paymentMethod: paymentFilter !== 'all' ? paymentFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      cashierId: cashierFilter === 'mine' ? profile?.id : undefined,
    }

    fetchSales(filters)
  }, [
    fetchSales,
    fromDate,
    toDate,
    customerFilter,
    paymentFilter,
    statusFilter,
    cashierFilter,
    profile?.id,
  ])

  const filteredSales = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()

    return sales.filter((sale) => {
      if (!term) return true

      const customerName = sale.customer_name ?? ''
      const haystack = [
        sale.invoice_number,
        customerName,
        sale.cashier_id,
        sale.payment_method,
        sale.status ?? '',
        sale.notes ?? '',
      ]
        .join(' ')
        .toLowerCase()

      return haystack.includes(term)
    })
  }, [sales, debouncedSearch])

  const summary = useMemo(() => {
    const totalTransactions = filteredSales.length
    const totalRevenue = filteredSales
      .filter((sale) => sale.status !== 'cancelled')
      .reduce((sum, sale) => sum + (sale.total_amount ?? 0), 0)
    const cancelledCount = filteredSales.filter(
      (sale) => sale.status === 'cancelled',
    ).length
    const totalDiscount = filteredSales.reduce(
      (sum, sale) => sum + (sale.discount_amount ?? 0),
      0,
    )

    return {
      totalTransactions,
      totalRevenue,
      cancelledCount,
      totalDiscount,
    }
  }, [filteredSales])

  const customerLookup = useMemo(() => {
    return new Map(activeCustomers.map((customer) => [customer.id, customer.name]))
  }, [activeCustomers])

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-background via-background to-muted/30 p-6 shadow-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.12),transparent_28%)]" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <Badge variant="outline" className="w-fit gap-1.5 rounded-full px-3 py-1">
              <ReceiptText className="h-3.5 w-3.5" />
              Riwayat Penjualan
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Daftar transaksi penjualan
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Pantau seluruh transaksi kasir, filter berdasarkan pelanggan, metode bayar, dan status,
              lalu buka detail transaksi untuk melihat item, pembayaran, atau pembatalan.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-2">
              <Link href="/pos">
                <ShoppingCart className="h-4 w-4" />
                Buka POS
              </Link>
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() =>
                fetchSales({
                  pageSize: 200,
                  ...(fromDate
                    ? {
                        dateRange: {
                          from: new Date(`${fromDate}T00:00:00`),
                          to: toDate
                            ? new Date(`${toDate}T23:59:59`)
                            : new Date(`${fromDate}T23:59:59`),
                        },
                      }
                    : toDate
                      ? {
                          dateRange: {
                            from: new Date(`${toDate}T00:00:00`),
                            to: new Date(`${toDate}T23:59:59`),
                          },
                        }
                      : {}),
                  customerId: customerFilter !== 'all' ? customerFilter : undefined,
                  paymentMethod: paymentFilter !== 'all' ? paymentFilter : undefined,
                  status: statusFilter !== 'all' ? statusFilter : undefined,
                  cashierId: cashierFilter === 'mine' ? profile?.id : undefined,
                })
              }
            >
              <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
              Muat ulang
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Transaksi terfilter</CardDescription>
            <CardTitle className="text-2xl">{summary.totalTransactions}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Berdasarkan filter aktif saat ini.
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Omzet bersih</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(summary.totalRevenue)}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Tidak termasuk transaksi yang dibatalkan.
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total diskon</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(summary.totalDiscount)}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Akumulasi diskon pada transaksi yang terlihat.
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Dibatalkan</CardDescription>
            <CardTitle className="text-2xl">{summary.cancelledCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Transaksi yang sudah dibatalkan.
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/70">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Filter transaksi</CardTitle>
              <CardDescription>Gunakan filter ini untuk mempersempit daftar penjualan.</CardDescription>
            </div>
            <Badge variant="outline" className="w-fit gap-1.5">
              <Filter className="h-3.5 w-3.5" />
              Sprint 3
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-6">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari invoice, pelanggan, kasir, atau catatan..."
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 xl:col-span-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Dari tanggal</label>
                <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Sampai tanggal</label>
                <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Pelanggan</label>
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua pelanggan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua pelanggan</SelectItem>
                  {activeCustomers.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Pembayaran</label>
              <Select value={paymentFilter} onValueChange={(value) => setPaymentFilter(value as PaymentFilter)}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua metode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua metode</SelectItem>
                  <SelectItem value="cash">Tunai</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                  <SelectItem value="credit">Kredit</SelectItem>
                  <SelectItem value="split">Split</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua status</SelectItem>
                  <SelectItem value="completed">Selesai</SelectItem>
                  <SelectItem value="cancelled">Dibatalkan</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="partial">Parsial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Kasir</label>
              <Select value={cashierFilter} onValueChange={(value) => setCashierFilter(value as 'all' | 'mine')}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua kasir" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua kasir</SelectItem>
                  <SelectItem value="mine">Transaksi saya</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="overflow-hidden rounded-2xl border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="whitespace-nowrap">Waktu</TableHead>
                  <TableHead className="whitespace-nowrap">Invoice</TableHead>
                  <TableHead className="whitespace-nowrap">Pelanggan</TableHead>
                  <TableHead className="whitespace-nowrap">Kasir</TableHead>
                  <TableHead className="whitespace-nowrap">Metode</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Total</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-40 text-center text-muted-foreground">
                      <div className="inline-flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Memuat transaksi...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-40 text-center text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : filteredSales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-56 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-6 text-muted-foreground">
                        <div className="rounded-full border border-border bg-background p-4 shadow-sm">
                          <CircleDollarSign className="h-8 w-8" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-medium text-foreground">Belum ada transaksi yang cocok</p>
                          <p className="text-sm">
                            Coba ubah filter, hapus kata kunci, atau buka POS untuk membuat transaksi baru.
                          </p>
                        </div>
                        <Button asChild variant="outline">
                          <Link href="/pos">
                            Buka POS
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSales.map((sale) => (
                    <TableRow key={sale.id} className="group">
                      <TableCell className="align-top whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(sale.transaction_date)}
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="space-y-1">
                          <Link href={`/sales/${sale.id}`} className="font-semibold text-foreground transition-colors hover:text-primary">
                            {sale.invoice_number}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {sale.customer_id ? `ID pelanggan: ${sale.customer_id}` : 'Walk-in customer'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="align-top">
                        {sale.customer_name ?? customerLookup.get(sale.customer_id ?? '') ?? '-'}
                      </TableCell>
                      <TableCell className="align-top font-mono text-xs text-muted-foreground">
                        {sale.cashier_id}
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant="outline" className={cn('capitalize', getPaymentClass(sale.payment_method))}>
                          {getPaymentLabel(sale.payment_method)}
                        </Badge>
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant="outline" className={getStatusClass(sale.status)}>
                          {getStatusLabel(sale.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="align-top text-right font-semibold">
                        {formatCurrency(sale.total_amount ?? 0)}
                      </TableCell>
                      <TableCell className="align-top text-right">
                        <Button asChild variant="ghost" size="sm" className="gap-1">
                          <Link href={`/sales/${sale.id}`}>
                            Detail
                            <ArrowRight className="h-4 w-4" />
                          </Link>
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
    </div>
  )
}
