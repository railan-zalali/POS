'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { Download, FileSpreadsheet, FileText, RefreshCw, Receipt, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { SectionCard, MetricCard, SimpleTable } from './ReportWidgets'
import { useReports, type SalesReportData } from '@/hooks/useReports'
import { useProducts } from '@/hooks/useProducts'
import { useCategories } from '@/hooks/useCategories'
import { useCustomers } from '@/hooks/useCustomers'
import { useUsers } from '@/hooks/useUsers'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort, getCurrentMonthRange } from '@/lib/utils/date'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, EmptyState } from '@/components/shared'
import { toast } from 'sonner'

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Tunai' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'credit', label: 'Kredit' },
  { value: 'split', label: 'Split' },
]

const STATUS_OPTIONS = [
  { value: 'completed', label: 'Completed' },
  { value: 'partial', label: 'Partial' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PIE_COLORS = ['#0f766e', '#2563eb', '#f59e0b', '#ef4444']

export function SalesReportView() {
  const { fetchSalesReport } = useReports()
  const { activeProducts } = useProducts()
  const { activeCategories } = useCategories()
  const { activeCustomers } = useCustomers()
  const { activeUsers, fetchUsers } = useUsers()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<SalesReportData | null>(null)
  const [dateRange, setDateRange] = useState(getCurrentMonthRange())
  const [categoryId, setCategoryId] = useState('')
  const [productId, setProductId] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [cashierId, setCashierId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [status, setStatus] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await fetchSalesReport({
        dateRange,
        categoryId: categoryId || undefined,
        productId: productId || undefined,
        customerId: customerId || undefined,
        cashierId: cashierId || undefined,
        paymentMethod: paymentMethod || undefined,
        status: status || undefined,
      })
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan penjualan'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [cashierId, categoryId, customerId, dateRange, fetchSalesReport, paymentMethod, productId, status])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  const chartData = useMemo(
    () =>
      (report?.byDate ?? []).map((row) => ({
        date: formatDateShort(row.date),
        amount: row.amount,
        count: row.count,
      })),
    [report?.byDate],
  )

  const paymentChart = useMemo(
    () =>
      Object.entries(report?.byPaymentMethod ?? {}).map(([name, value]) => ({
        name,
        value: value.amount,
        count: value.count,
      })),
    [report?.byPaymentMethod],
  )

  const exportRows = useMemo(
    () =>
      (report?.rows ?? []).map((row) => [
        row.invoiceNumber,
        row.date,
        row.customerName ?? '-',
        row.paymentMethod,
        row.status,
        row.subtotal,
        row.discountAmount,
        row.taxAmount,
        row.totalAmount,
      ]),
    [report?.rows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'laporan-penjualan',
      sheetName: 'Penjualan',
      title: 'Laporan Penjualan',
      subtitle: 'Analisis transaksi, metode pembayaran, dan tren pendapatan.',
      dateRange: `${dateRange.from.toLocaleDateString('id-ID')} - ${dateRange.to.toLocaleDateString('id-ID')}`,
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Invoice', 'Tanggal', 'Pelanggan', 'Metode Bayar', 'Status', 'Subtotal', 'Diskon', 'Pajak', 'Total'],
      rows: exportRows,
      summary: [
        { label: 'Revenue', value: formatCurrency(report?.totalRevenue ?? 0) },
        { label: 'Transaksi', value: String(report?.totalTransactions ?? 0) },
        { label: 'Diskon', value: formatCurrency(report?.totalDiscount ?? 0) },
        { label: 'Pajak', value: formatCurrency(report?.totalTax ?? 0) },
        { label: 'Rata-rata', value: formatCurrency(report?.averageTransactionValue ?? 0) },
      ],
    }),
    [
      dateRange.from,
      dateRange.to,
      exportRows,
      report?.averageTransactionValue,
      report?.totalDiscount,
      report?.totalRevenue,
      report?.totalTax,
      report?.totalTransactions,
    ],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Penjualan"
        description="Analisis transaksi, metode pembayaran, dan tren pendapatan."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={loadReport} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleExportCsv} disabled={!report || report.rows.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={handleExportXlsx} disabled={!report || report.rows.length === 0}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Excel
            </Button>
            <Button variant="outline" onClick={handleExportPdf} disabled={!report || report.rows.length === 0}>
              <FileText className="mr-2 h-4 w-4" />
              PDF
            </Button>
            <Button variant="outline" onClick={handlePrint} disabled={!report || report.rows.length === 0}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        }
      />

      <Card className="border-border/70 shadow-sm">
        <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-end">
          <div className="flex-1 min-w-[260px]">
            <label className="mb-2 block text-sm font-medium">Rentang tanggal</label>
            <DateRangePicker value={dateRange} onChange={(range) => range && setDateRange(range)} />
          </div>
          <div className="min-w-[200px]">
            <label className="mb-2 block text-sm font-medium">Metode bayar</label>
            <Select value={paymentMethod || 'all'} onValueChange={(value) => setPaymentMethod(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua metode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua metode</SelectItem>
                {PAYMENT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[200px]">
            <label className="mb-2 block text-sm font-medium">Status</label>
            <Select value={status || 'all'} onValueChange={(value) => setStatus(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[220px]">
            <label className="mb-2 block text-sm font-medium">Kategori</label>
            <Select value={categoryId || 'all'} onValueChange={(value) => setCategoryId(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua kategori</SelectItem>
                {activeCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[220px]">
            <label className="mb-2 block text-sm font-medium">Produk</label>
            <Select value={productId || 'all'} onValueChange={(value) => setProductId(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua produk" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua produk</SelectItem>
                {activeProducts.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[220px]">
            <label className="mb-2 block text-sm font-medium">Pelanggan</label>
            <Select value={customerId || 'all'} onValueChange={(value) => setCustomerId(value === 'all' ? '' : value)}>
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
          <div className="min-w-[220px]">
            <label className="mb-2 block text-sm font-medium">Kasir</label>
            <Select value={cashierId || 'all'} onValueChange={(value) => setCashierId(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua kasir" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua kasir</SelectItem>
                {activeUsers.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Revenue" value={formatCurrency(report?.totalRevenue ?? 0)} icon={<Receipt className="h-4 w-4 text-primary" />} />
        <MetricCard label="Transaksi" value={String(report?.totalTransactions ?? 0)} description="Total transaksi selesai" />
        <MetricCard label="Diskon" value={formatCurrency(report?.totalDiscount ?? 0)} description="Akumulasi diskon transaksi" />
        <MetricCard label="Rata-rata transaksi" value={formatCurrency(report?.averageTransactionValue ?? 0)} description="Nilai rata-rata per transaksi" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Tren Pendapatan" description="Pendapatan harian dalam rentang yang dipilih.">
          <div className="h-[320px]">
            {chartData.length === 0 ? (
              <EmptyState icon={Receipt} title="Belum ada data penjualan" description="Transaksi selesai akan muncul di sini." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Bar dataKey="amount" name="Revenue" fill="#0f766e" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Metode Pembayaran" description="Komposisi nilai per metode bayar.">
          <div className="h-[320px]">
            {paymentChart.length === 0 ? (
              <EmptyState icon={Receipt} title="Belum ada metode pembayaran" description="Metode bayar muncul setelah ada transaksi." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentChart} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={3}>
                    {paymentChart.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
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

      <SectionCard title="Detail Transaksi" description="Daftar transaksi pada periode terpilih.">
        <SimpleTable
          headers={['Invoice', 'Tanggal', 'Pelanggan', 'Metode', 'Status', 'Total']}
          rows={(report?.rows ?? []).map((row) => [
            row.invoiceNumber,
            formatDateShort(row.date),
            row.customerName ?? '-',
            row.paymentMethod,
            row.status,
            formatCurrency(row.totalAmount),
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada transaksi"
          emptyDescription="Belum ada data transaksi pada filter yang dipilih."
        />
      </SectionCard>
    </div>
  )
}
