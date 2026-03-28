'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, AlertTriangle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type ExpiryReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import { downloadCsv } from '@/lib/utils/export'
import { toast } from 'sonner'

const DAYS_OPTIONS = [7, 14, 30, 60, 90]

export function ExpiryReportView() {
  const { fetchExpiryReport } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ExpiryReportData | null>(null)
  const [daysAhead, setDaysAhead] = useState(30)

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await fetchExpiryReport(daysAhead)
        setReport(data)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memuat laporan kadaluarsa'
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    }

    void run()
  }, [daysAhead, fetchExpiryReport])

  const exportRows = useMemo(
    () =>
      (report?.rows ?? []).map((row) => [
        row.batchNumber,
        row.productName,
        row.productCode,
        row.categoryName ?? '-',
        row.remainingQty,
        row.unitName ?? '-',
        row.expireDate,
        row.daysUntilExpiry,
        row.stockValue,
      ]),
    [report?.rows],
  )

  const handleExport = () => {
    downloadCsv(
      'laporan-kadaluarsa.csv',
      ['Batch', 'Produk', 'Kode', 'Kategori', 'Sisa', 'Unit', 'Expired', 'Sisa Hari', 'Nilai'],
      exportRows,
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Kadaluarsa"
        description="Pantau batch yang sudah lewat atau akan lewat masa expired."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => window.location.reload()} disabled={loading}>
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
        <CardContent className="p-4">
          <label className="mb-2 block text-sm font-medium">Jangka waktu</label>
          <Select value={String(daysAhead)} onValueChange={(value) => setDaysAhead(Number(value))}>
            <SelectTrigger className="max-w-[220px]">
              <SelectValue placeholder="Pilih periode" />
            </SelectTrigger>
            <SelectContent>
              {DAYS_OPTIONS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {days} hari ke depan
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Expired" value={String(report?.expiredCount ?? 0)} icon={<AlertTriangle className="h-4 w-4 text-red-600" />} />
        <MetricCard label="Hari ini" value={String(report?.expiringTodayCount ?? 0)} description="Batch yang habis hari ini" />
        <MetricCard label="7 hari" value={String(report?.expiringThisWeekCount ?? 0)} description="Batch yang perlu prioritas" />
        <MetricCard label="Nilai at risk" value={formatCurrency(report?.totalAtRiskValue ?? 0)} description="Estimasi nilai batch berisiko" />
      </div>

      <SectionCard title="Detail Batch" description="Batch yang akan/kedaluwarsa sesuai periode terpilih.">
        <SimpleTable
          headers={['Batch', 'Produk', 'Qty', 'Expired', 'Sisa Hari', 'Nilai']}
          rows={(report?.rows ?? []).map((row) => [
            row.batchNumber,
            <div key={`${row.batchId}-name`} className="space-y-1">
              <p className="font-medium">{row.productName}</p>
              <p className="text-xs text-muted-foreground">{row.productCode}</p>
            </div>,
            `${row.remainingQty} ${row.unitName ?? ''}`.trim(),
            row.expireDate,
            <span key={`${row.batchId}-days`} className={row.daysUntilExpiry <= 7 ? 'font-semibold text-amber-600' : ''}>
              {row.daysUntilExpiry}
            </span>,
            formatCurrency(row.stockValue),
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada batch expired"
          emptyDescription="Batch akan muncul setelah ada stok dengan tanggal expired."
        />
      </SectionCard>
    </div>
  )
}
