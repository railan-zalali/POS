'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileSpreadsheet, FileText, RefreshCw, CreditCard, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type ReceivablesReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { toast } from 'sonner'

export function ReceivablesReportView() {
  const { fetchReceivablesReport } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ReceivablesReportData | null>(null)
  const [search, setSearch] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchReceivablesReport()
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan piutang'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [fetchReceivablesReport])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return report?.rows ?? []

    return (report?.rows ?? []).filter((row) =>
      [row.customerName, row.phone ?? ''].join(' ').toLowerCase().includes(term),
    )
  }, [report?.rows, search])

  const agingBuckets = useMemo(() => {
    const now = new Date()
    const buckets = {
      lt30: 0,
      d31_60: 0,
      d61_90: 0,
      gt90: 0,
    }

    for (const row of filteredRows) {
      if (!row.outstandingBalance || row.outstandingBalance <= 0 || !row.lastTransactionDate) continue
      const last = new Date(row.lastTransactionDate)
      const diff = Math.max(0, Math.floor((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)))
      if (diff <= 30) buckets.lt30 += 1
      else if (diff <= 60) buckets.d31_60 += 1
      else if (diff <= 90) buckets.d61_90 += 1
      else buckets.gt90 += 1
    }

    return buckets
  }, [filteredRows])

  const exportRows = useMemo(
    () =>
      filteredRows.map((row) => [
        row.customerName,
        row.phone ?? '-',
        row.creditLimit,
        row.outstandingBalance,
        row.availableCredit,
        row.utilizationPercent.toFixed(1),
        row.lastTransactionDate ?? '-',
      ]),
    [filteredRows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'laporan-piutang',
      sheetName: 'Piutang',
      title: 'Laporan Piutang',
      subtitle: 'Pantau saldo piutang, batas kredit, dan pelanggan yang berisiko.',
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Pelanggan', 'Telepon', 'Limit', 'Outstanding', 'Available', 'Utilization %', 'Transaksi Terakhir'],
      rows: exportRows,
      summary: [
        { label: '<=30 hari', value: String(agingBuckets.lt30) },
        { label: '31-60 hari', value: String(agingBuckets.d31_60) },
        { label: '61-90 hari', value: String(agingBuckets.d61_90) },
        { label: '>90 hari', value: String(agingBuckets.gt90) },
      ],
    }),
    [agingBuckets.d31_60, agingBuckets.d61_90, agingBuckets.gt90, agingBuckets.lt30, exportRows],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Piutang"
        description="Pantau saldo piutang, batas kredit, dan pelanggan yang berisiko."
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
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama pelanggan atau telepon..." />
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Outstanding" value={formatCurrency(report?.totalOutstanding ?? 0)} icon={<CreditCard className="h-4 w-4 text-primary" />} />
        <MetricCard label="Pelanggan berpiutang" value={String(report?.totalCustomersWithBalance ?? 0)} description="Aktif dengan saldo > 0" />
        <MetricCard label="Over limit" value={String(report?.overLimitCount ?? 0)} description="Melebihi batas kredit" />
        <MetricCard label="Filtered" value={String(filteredRows.length)} description="Hasil pencarian saat ini" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="0-30 hari" value={String(agingBuckets.lt30)} description="Saldo piutang terbaru" />
        <MetricCard label="31-60 hari" value={String(agingBuckets.d31_60)} description="Perlu perhatian" />
        <MetricCard label="61-90 hari" value={String(agingBuckets.d61_90)} description="Masuk kategori aging" />
        <MetricCard label=">90 hari" value={String(agingBuckets.gt90)} description="Risiko tertinggi" />
      </div>

      <SectionCard title="Detail Piutang" description="Daftar pelanggan dengan saldo piutang aktif.">
        <SimpleTable
          headers={['Pelanggan', 'Telepon', 'Limit', 'Outstanding', 'Available', 'Utilization', 'Terakhir']}
          rows={filteredRows.map((row) => [
            row.customerName,
            row.phone ?? '-',
            formatCurrency(row.creditLimit),
            formatCurrency(row.outstandingBalance),
            formatCurrency(row.availableCredit),
            `${row.utilizationPercent.toFixed(1)}%`,
            row.lastTransactionDate ?? '-',
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada piutang"
          emptyDescription="Belum ada pelanggan dengan saldo piutang aktif."
        />
      </SectionCard>
    </div>
  )
}
