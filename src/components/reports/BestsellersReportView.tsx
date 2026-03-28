'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, FileSpreadsheet, FileText, RefreshCw, Trophy, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { PageHeader, EmptyState } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type BestsellersReportData } from '@/hooks/useReports'
import { useCategories } from '@/hooks/useCategories'
import { formatCurrency } from '@/lib/utils/currency'
import { getCurrentMonthRange } from '@/lib/utils/date'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

export function BestsellersReportView() {
  const { fetchBestsellersReport } = useReports()
  const { activeCategories } = useCategories()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<BestsellersReportData | null>(null)
  const [dateRange, setDateRange] = useState(getCurrentMonthRange())
  const [categoryId, setCategoryId] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchBestsellersReport({
        dateRange,
        categoryId: categoryId || undefined,
      })
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan produk terlaris'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [categoryId, dateRange, fetchBestsellersReport])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const chartData = useMemo(
    () =>
      (report?.rows ?? []).slice(0, 10).map((row) => ({
        name: row.productName,
        quantitySold: row.quantitySold,
        revenue: row.revenue,
      })),
    [report?.rows],
  )

  const exportRows = useMemo(
    () =>
      (report?.rows ?? []).map((row) => [
        row.productCode,
        row.productName,
        row.categoryName ?? '-',
        row.quantitySold,
        row.unitName ?? '-',
        row.revenue,
        row.transactionCount,
      ]),
    [report?.rows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'produk-terlaris',
      sheetName: 'Terlaris',
      title: 'Produk Terlaris',
      subtitle: 'Ranking produk berdasarkan qty dan revenue.',
      dateRange: `${dateRange.from.toLocaleDateString('id-ID')} - ${dateRange.to.toLocaleDateString('id-ID')}`,
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Kode', 'Produk', 'Kategori', 'Qty', 'Unit', 'Revenue', 'Transaksi'],
      rows: exportRows,
      summary: [
        { label: 'Top quantity', value: report?.topProductByQuantity?.productName ?? '-' },
        { label: 'Top revenue', value: report?.topProductByRevenue?.productName ?? '-' },
        { label: 'Jumlah produk', value: String(report?.rows.length ?? 0) },
        { label: 'Revenue total', value: formatCurrency((report?.rows ?? []).reduce((sum, row) => sum + row.revenue, 0)) },
      ],
    }),
    [dateRange.from, dateRange.to, exportRows, report?.rows, report?.topProductByQuantity?.productName, report?.topProductByRevenue?.productName],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Produk Terlaris"
        description="Ranking produk berdasarkan qty dan revenue."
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
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Top quantity" value={report?.topProductByQuantity?.productName ?? '-'} description={report?.topProductByQuantity ? `${report.topProductByQuantity.quantitySold} unit terjual` : 'Belum ada data'} icon={<Trophy className="h-4 w-4 text-primary" />} />
        <MetricCard label="Top revenue" value={report?.topProductByRevenue?.productName ?? '-'} description={report?.topProductByRevenue ? formatCurrency(report.topProductByRevenue.revenue) : 'Belum ada data'} />
        <MetricCard label="Jumlah produk" value={String(report?.rows.length ?? 0)} description="Produk unik terjual" />
        <MetricCard label="Revenue total" value={formatCurrency((report?.rows ?? []).reduce((sum, row) => sum + row.revenue, 0))} description="Revenue semua produk" />
      </div>

      <SectionCard title="Top 10 Produk" description="Diagram qty terjual untuk 10 produk teratas.">
        <div className="h-[320px]">
          {chartData.length === 0 ? (
            <EmptyState icon={Trophy} title="Belum ada data terlaris" description="Akan terisi setelah ada transaksi selesai." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="quantitySold" fill="#0f766e" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Detail Produk Terlaris" description="Ranking produk berdasarkan periode dan kategori.">
        <SimpleTable
          headers={['Produk', 'Kategori', 'Qty', 'Revenue', 'Transaksi']}
          rows={(report?.rows ?? []).map((row) => [
            <div key={`${row.productId}-name`} className="space-y-1">
              <p className="font-medium">{row.productName}</p>
              <p className="text-xs text-muted-foreground">{row.productCode}</p>
            </div>,
            row.categoryName ?? '-',
            row.quantitySold,
            formatCurrency(row.revenue),
            row.transactionCount,
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada produk terlaris"
          emptyDescription="Data akan muncul setelah ada penjualan pada periode dipilih."
        />
      </SectionCard>
    </div>
  )
}
