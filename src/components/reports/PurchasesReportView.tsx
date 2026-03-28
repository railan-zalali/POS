'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, FileSpreadsheet, FileText, RefreshCw, Truck, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { PageHeader, EmptyState } from '@/components/shared'
import { SectionCard, MetricCard, SimpleTable } from './ReportWidgets'
import { useReports, type PurchasesReportData } from '@/hooks/useReports'
import { useSuppliers } from '@/hooks/useSuppliers'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort, getCurrentMonthRange } from '@/lib/utils/date'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'partial_received', label: 'Partial' },
  { value: 'fully_received', label: 'Fully Received' },
  { value: 'cancelled', label: 'Cancelled' },
]

export function PurchasesReportView() {
  const { fetchPurchasesReport } = useReports()
  const { activeSuppliers } = useSuppliers()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<PurchasesReportData | null>(null)
  const [dateRange, setDateRange] = useState(getCurrentMonthRange())
  const [supplierId, setSupplierId] = useState('')
  const [status, setStatus] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await fetchPurchasesReport({
        dateRange,
        supplierId: supplierId || undefined,
        status: status || undefined,
      })
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan pembelian'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [dateRange, fetchPurchasesReport, supplierId, status])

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

  const exportRows = useMemo(
    () =>
      (report?.rows ?? []).map((row) => [
        row.poNumber,
        row.date,
        row.supplierName ?? '-',
        row.status,
        row.subtotal,
        row.taxAmount,
        row.totalAmount,
      ]),
    [report?.rows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'laporan-pembelian',
      sheetName: 'Pembelian',
      title: 'Laporan Pembelian',
      subtitle: 'Ringkasan pembelian per supplier, periode, dan status PO.',
      dateRange: `${dateRange.from.toLocaleDateString('id-ID')} - ${dateRange.to.toLocaleDateString('id-ID')}`,
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['PO', 'Tanggal', 'Supplier', 'Status', 'Subtotal', 'Pajak', 'Total'],
      rows: exportRows,
      summary: [
        { label: 'Total belanja', value: formatCurrency(report?.totalSpend ?? 0) },
        { label: 'Purchase order', value: String(report?.totalOrders ?? 0) },
        { label: 'Supplier aktif', value: String(report?.bySupplier.length ?? 0) },
        {
          label: 'Rata-rata PO',
          value: formatCurrency((report?.totalOrders ?? 0) > 0 ? (report?.totalSpend ?? 0) / (report?.totalOrders ?? 1) : 0),
        },
      ],
    }),
    [dateRange.from, dateRange.to, exportRows, report?.bySupplier.length, report?.totalOrders, report?.totalSpend],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Pembelian"
        description="Ringkasan pembelian per supplier, periode, dan status PO."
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
          <div className="min-w-[220px]">
            <label className="mb-2 block text-sm font-medium">Supplier</label>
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
          </div>
          <div className="min-w-[220px]">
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
        <MetricCard label="Total belanja" value={formatCurrency(report?.totalSpend ?? 0)} icon={<Truck className="h-4 w-4 text-primary" />} />
        <MetricCard label="Purchase order" value={String(report?.totalOrders ?? 0)} description="Total PO dalam periode" />
        <MetricCard label="Supplier aktif" value={String(report?.bySupplier.length ?? 0)} description="Supplier dengan pembelian" />
        <MetricCard label="Rata-rata PO" value={formatCurrency((report?.totalOrders ?? 0) > 0 ? (report?.totalSpend ?? 0) / (report?.totalOrders ?? 1) : 0)} description="Nilai rata-rata per PO" />
      </div>

      <SectionCard title="Tren Pembelian" description="Nilai pembelian per hari berdasarkan PO.">
        <div className="h-[320px]">
          {chartData.length === 0 ? (
            <EmptyState icon={Truck} title="Belum ada data pembelian" description="PO akan muncul setelah ada transaksi pembelian." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
                <Bar dataKey="amount" name="Pembelian" fill="#0f766e" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Detail Purchase Order" description="Daftar PO sesuai filter yang dipilih.">
          <SimpleTable
            headers={['PO', 'Tanggal', 'Supplier', 'Status', 'Total']}
            rows={(report?.rows ?? []).map((row) => [
              row.poNumber,
              formatDateShort(row.date),
              row.supplierName ?? '-',
              row.status,
              formatCurrency(row.totalAmount),
            ])}
            isLoading={loading}
            emptyTitle="Tidak ada purchase order"
            emptyDescription="Belum ada PO pada periode yang dipilih."
          />
        </SectionCard>

        <SectionCard title="Top Supplier" description="Supplier dengan nilai pembelian terbesar.">
          <SimpleTable
            headers={['Supplier', 'Count', 'Total']}
            rows={(report?.bySupplier ?? [])
              .slice(0, 8)
              .map((row) => [
                row.supplierName,
                row.count,
                formatCurrency(row.amount),
              ])}
            isLoading={loading}
            emptyTitle="Belum ada supplier"
            emptyDescription="Supplier akan muncul setelah ada pembelian."
          />
        </SectionCard>
      </div>
    </div>
  )
}
