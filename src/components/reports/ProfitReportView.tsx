'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, FileSpreadsheet, FileText, RefreshCw, TrendingUp, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { PageHeader, EmptyState } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type ProfitReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort, getCurrentMonthRange } from '@/lib/utils/date'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { toast } from 'sonner'

export function ProfitReportView() {
  const { fetchProfitReport } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ProfitReportData | null>(null)
  const [dateRange, setDateRange] = useState(getCurrentMonthRange())

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchProfitReport({ dateRange })
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan laba rugi'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [dateRange, fetchProfitReport])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const chartData = useMemo(
    () =>
      (report?.byDate ?? []).map((row) => ({
        date: formatDateShort(row.date),
        revenue: row.revenue,
        cogs: row.cogs,
        profit: row.profit,
      })),
    [report?.byDate],
  )

  const exportRows = useMemo(
    () =>
      (report?.rows ?? []).map((row) => [
        row.date,
        row.invoiceNumber,
        row.revenue,
        row.cogs,
        row.grossProfit,
        row.grossMarginPercent,
      ]),
    [report?.rows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'laporan-laba-rugi',
      sheetName: 'LabaRugi',
      title: 'Laporan Laba Rugi',
      subtitle: 'Analisis revenue, HPP, dan laba kotor per periode.',
      dateRange: `${dateRange.from.toLocaleDateString('id-ID')} - ${dateRange.to.toLocaleDateString('id-ID')}`,
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Tanggal', 'Invoice', 'Revenue', 'HPP', 'Laba Kotor', 'Margin %'],
      rows: exportRows,
      summary: [
        { label: 'Revenue', value: formatCurrency(report?.totalRevenue ?? 0) },
        { label: 'HPP', value: formatCurrency(report?.totalCogs ?? 0) },
        { label: 'Laba kotor', value: formatCurrency(report?.totalGrossProfit ?? 0) },
        { label: 'Margin rata-rata', value: `${(report?.averageMarginPercent ?? 0).toFixed(1)}%` },
      ],
    }),
    [dateRange.from, dateRange.to, exportRows, report?.averageMarginPercent, report?.totalCogs, report?.totalGrossProfit, report?.totalRevenue],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Laba Rugi"
        description="Analisis revenue, HPP, dan laba kotor per periode."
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
        <CardContent className="p-4">
          <DateRangePicker value={dateRange} onChange={(range) => range && setDateRange(range)} />
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Revenue" value={formatCurrency(report?.totalRevenue ?? 0)} icon={<TrendingUp className="h-4 w-4 text-primary" />} />
        <MetricCard label="HPP" value={formatCurrency(report?.totalCogs ?? 0)} description="Cost of goods sold" />
        <MetricCard label="Laba kotor" value={formatCurrency(report?.totalGrossProfit ?? 0)} description="Selisih revenue dan HPP" />
        <MetricCard label="Margin rata-rata" value={`${(report?.averageMarginPercent ?? 0).toFixed(1)}%`} description="Rata-rata margin" />
      </div>

      <SectionCard title="Tren Laba Kotor" description="Revenue, HPP, dan profit per hari.">
        <div className="h-[320px]">
          {chartData.length === 0 ? (
            <EmptyState icon={TrendingUp} title="Belum ada data laba rugi" description="Akan muncul ketika transaksi selesai tersedia." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
                <Bar dataKey="revenue" name="Revenue" fill="#2563eb" radius={[10, 10, 0, 0]} />
                <Bar dataKey="cogs" name="HPP" fill="#f59e0b" radius={[10, 10, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#0f766e" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Detail Profit" description="Ringkasan per transaksi.">
        <SimpleTable
          headers={['Tanggal', 'Invoice', 'Revenue', 'HPP', 'Profit', 'Margin']}
          rows={(report?.rows ?? []).map((row) => [
            formatDateShort(row.date),
            row.invoiceNumber,
            formatCurrency(row.revenue),
            formatCurrency(row.cogs),
            formatCurrency(row.grossProfit),
            `${row.grossMarginPercent.toFixed(1)}%`,
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada transaksi selesai"
          emptyDescription="Laporan laba rugi akan terisi setelah ada transaksi completed."
        />
      </SectionCard>
    </div>
  )
}
