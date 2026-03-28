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
import { Download, RefreshCw, Receipt } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { SectionCard, MetricCard, SimpleTable } from './ReportWidgets'
import { useReports, type SalesReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort, getCurrentMonthRange } from '@/lib/utils/date'
import { downloadCsv } from '@/lib/utils/export'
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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<SalesReportData | null>(null)
  const [dateRange, setDateRange] = useState(getCurrentMonthRange())
  const [paymentMethod, setPaymentMethod] = useState('')
  const [status, setStatus] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await fetchSalesReport({
        dateRange,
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
  }, [dateRange, fetchSalesReport, paymentMethod, status])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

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

  const handleExport = () => {
    downloadCsv(
      'laporan-penjualan.csv',
      ['Invoice', 'Tanggal', 'Pelanggan', 'Metode Bayar', 'Status', 'Subtotal', 'Diskon', 'Pajak', 'Total'],
      exportRows,
    )
  }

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
            <Button variant="outline" onClick={handleExport} disabled={!report || report.rows.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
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
