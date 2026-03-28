'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  CreditCard,
  Package,
  ShoppingCart,
  Truck,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, KPISkeleton, PageHeader } from '@/components/shared'
import { SectionCard, MetricCard, SimpleTable } from './ReportWidgets'
import {
  useReports,
  type SalesReportData,
  type BestsellersReportData,
  type StockReportData,
  type ExpiryReportData,
  type CategoryBreakdownRow,
  type RecentTransactionRow,
} from '@/hooks/useReports'
import type { DashboardKPI } from '@/types/app'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort } from '@/lib/utils/date'
import { getCurrentMonthRange } from '@/lib/utils/date'
import { toast } from 'sonner'

const COLORS = ['#0f766e', '#2563eb', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6']

interface DashboardPayload {
  kpi: DashboardKPI
  sales: SalesReportData
  bestsellers: BestsellersReportData
  stock: StockReportData
  expiry: ExpiryReportData
  categoryBreakdown: CategoryBreakdownRow[]
  recentTransactions: RecentTransactionRow[]
}

export function DashboardOverview() {
  const {
    fetchDashboardKPI,
    fetchSalesReport,
    fetchBestsellersReport,
    fetchStockReport,
    fetchExpiryReport,
    fetchSalesCategoryBreakdown,
    fetchRecentTransactions,
  } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<DashboardPayload | null>(null)

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setError(null)

      try {
        const [kpi, sales, bestsellers, stock, expiry, categoryBreakdown, recentTransactions] = await Promise.all([
          fetchDashboardKPI(),
          fetchSalesReport({ dateRange: getCurrentMonthRange() }),
          fetchBestsellersReport({ dateRange: getCurrentMonthRange() }),
          fetchStockReport(),
          fetchExpiryReport(30),
          fetchSalesCategoryBreakdown({ dateRange: getCurrentMonthRange() }),
          fetchRecentTransactions(5),
        ])

        setData({ kpi, sales, bestsellers, stock, expiry, categoryBreakdown, recentTransactions })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memuat dashboard'
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    }

    void run()
  }, [fetchBestsellersReport, fetchDashboardKPI, fetchExpiryReport, fetchRecentTransactions, fetchSalesCategoryBreakdown, fetchSalesReport, fetchStockReport])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Ringkasan operasional toko, stok kritis, dan performa transaksi."
        />
        <KPISkeleton count={4} />
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="h-[460px] rounded-2xl bg-muted animate-pulse" />
          <div className="h-[460px] rounded-2xl bg-muted animate-pulse" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle>Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            {error ?? 'Data dashboard belum tersedia.'}
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard">Muat ulang</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const categoryChart = data.categoryBreakdown.map((row) => ({
    name: row.categoryName,
    value: row.amount,
    count: row.count,
  }))

  const salesChart = data.sales.byDate.map((row) => ({
    date: formatDateShort(row.date),
    amount: row.amount,
    count: row.count,
  }))

  const topProducts = data.bestsellers.rows.slice(0, 5)
  const lowStockProducts = data.stock.rows.filter((row) => row.isLowStock).slice(0, 5)
  const expiryRows = data.expiry.rows.slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan operasional toko, stok kritis, dan performa transaksi."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/pos">
                <ShoppingCart className="mr-2 h-4 w-4" />
                POS Baru
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/purchases/orders/new">
                <Truck className="mr-2 h-4 w-4" />
                PO Baru
              </Link>
            </Button>
            <Button asChild>
              <Link href="/products/new">
                <Package className="mr-2 h-4 w-4" />
                Tambah Produk
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Penjualan hari ini"
          value={formatCurrency(data.kpi.todaySales)}
          description={`${data.kpi.todayTransactions} transaksi berhasil`}
          icon={<BarChart3 className="h-4 w-4 text-primary" />}
        />
        <MetricCard
          label="Penjualan minggu ini"
          value={formatCurrency(data.kpi.weekSales)}
          description={`${data.kpi.weekTransactions} transaksi minggu ini`}
          icon={<ArrowUpRight className="h-4 w-4 text-primary" />}
        />
        <MetricCard
          label="Penjualan bulan ini"
          value={formatCurrency(data.kpi.monthSales)}
          description={`${data.kpi.monthGrowthPercent >= 0 ? '+' : ''}${data.kpi.monthGrowthPercent.toFixed(1)}% vs bulan lalu`}
          icon={<ArrowUpRight className="h-4 w-4 text-primary" />}
        />
        <MetricCard
          label="Total pelanggan"
          value={String(data.kpi.totalCustomers)}
          description="Pelanggan aktif terdaftar"
          icon={<CreditCard className="h-4 w-4 text-primary" />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <SectionCard
          title="Tren Penjualan Bulan Ini"
          description="Total penjualan harian berdasarkan transaksi selesai."
        >
          <div className="h-[320px]">
            {salesChart.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Belum ada data penjualan"
                description="Transaksi bulan ini belum tersedia."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Bar dataKey="amount" fill="#0f766e" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Kategori Penjualan" description="Komposisi nilai transaksi per kategori produk.">
          <div className="h-[320px]">
            {categoryChart.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="Belum ada transaksi"
                description="Kategori produk akan muncul setelah ada transaksi."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChart}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                  >
                    {categoryChart.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Stok Rendah"
          description="Lima produk dengan stok paling kritis."
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/reports/stock">Lihat laporan stok</Link>
            </Button>
          }
        >
          <SimpleTable
            headers={['Produk', 'Stok', 'Min', 'Nilai']}
            rows={lowStockProducts.map((row) => [
              <div key={`${row.productId}-name`} className="space-y-1">
                <p className="font-medium">{row.productName}</p>
                <p className="text-xs text-muted-foreground">{row.productCode}</p>
              </div>,
              <span key={`${row.productId}-stock`} className="font-semibold text-amber-600">
                {row.currentStock}
              </span>,
              row.minStock ?? '-',
              formatCurrency(row.stockValue),
            ])}
            emptyTitle="Tidak ada stok rendah"
            emptyDescription="Semua produk aman pada level stok saat ini."
          />
        </SectionCard>

        <SectionCard
          title="Kadaluarsa Mendekat"
          description="Batch yang perlu dipantau dalam 30 hari ke depan."
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/reports/expiry">Lihat laporan expiry</Link>
            </Button>
          }
        >
          <SimpleTable
            headers={['Batch', 'Produk', 'Sisa', 'Sisa hari']}
            rows={expiryRows.map((row) => [
              <div key={`${row.batchId}-batch`} className="space-y-1">
                <p className="font-medium">{row.batchNumber}</p>
                <p className="text-xs text-muted-foreground">{row.categoryName ?? '-'}</p>
              </div>,
              row.productName,
              `${row.remainingQty} ${row.unitName ?? ''}`.trim(),
              <span
                key={`${row.batchId}-days`}
                className={row.daysUntilExpiry <= 7 ? 'font-semibold text-amber-600' : ''}
              >
                {row.daysUntilExpiry}
              </span>,
            ])}
            emptyTitle="Tidak ada batch kedaluwarsa"
            emptyDescription="Tidak ada batch yang perlu dipantau sekarang."
          />
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Produk Terlaris"
          description="Top 5 berdasarkan kuantitas terjual."
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/reports/bestsellers">Lihat laporan terlaris</Link>
            </Button>
          }
        >
          <SimpleTable
            headers={['Produk', 'Qty', 'Revenue']}
            rows={topProducts.map((row) => [
              <div key={`${row.productId}-name`} className="space-y-1">
                <p className="font-medium">{row.productName}</p>
                <p className="text-xs text-muted-foreground">{row.categoryName ?? '-'}</p>
              </div>,
              row.quantitySold,
              formatCurrency(row.revenue),
            ])}
            emptyTitle="Belum ada produk terlaris"
            emptyDescription="Data muncul setelah ada transaksi selesai."
          />
        </SectionCard>

        <SectionCard
          title="Aksi Cepat"
          description="Shortcut untuk tugas operasional paling sering dipakai."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="border-border/70 bg-muted/20 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <p className="text-sm font-medium">KPI penjualan</p>
                <p className="text-sm text-muted-foreground">
                  Monitoring penjualan harian dan bulanan.
                </p>
              </CardContent>
            </Card>
            <Card className="border-border/70 bg-muted/20 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <p className="text-sm font-medium">Stok kritis</p>
                <p className="text-sm text-muted-foreground">
                  Produk dan batch yang perlu diprioritaskan.
                </p>
              </CardContent>
            </Card>
            <Card className="border-border/70 bg-muted/20 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <p className="text-sm font-medium">Purchase order</p>
                <p className="text-sm text-muted-foreground">
                  Buat PO baru langsung dari dashboard.
                </p>
              </CardContent>
            </Card>
            <Card className="border-border/70 bg-muted/20 shadow-sm">
              <CardContent className="space-y-2 p-4">
                <p className="text-sm font-medium">Inventory health</p>
                <p className="text-sm text-muted-foreground">
                  Pantau expiry, low stock, dan penerimaan barang.
                </p>
              </CardContent>
            </Card>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Transaksi Terbaru"
        description="Lima transaksi selesai paling baru."
      >
        <SimpleTable
          headers={['Invoice', 'Tanggal', 'Pelanggan', 'Total']}
          rows={data.recentTransactions.map((row) => [
            <Link
              key={`${row.id}-invoice`}
              href={`/sales/${row.id}`}
              className="font-medium text-primary hover:underline"
            >
              {row.invoiceNumber}
            </Link>,
            formatDateShort(row.transactionDate),
            row.customerName ?? 'Walk-in customer',
            formatCurrency(row.totalAmount),
          ])}
          emptyTitle="Belum ada transaksi"
          emptyDescription="Transaksi terbaru akan muncul setelah ada penjualan."
        />
      </SectionCard>
    </div>
  )
}
