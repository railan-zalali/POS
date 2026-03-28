'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, CreditCard } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type ReceivablesReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import { downloadCsv } from '@/lib/utils/export'
import { toast } from 'sonner'

export function ReceivablesReportView() {
  const { fetchReceivablesReport } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<ReceivablesReportData | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const run = async () => {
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
    }

    void run()
  }, [fetchReceivablesReport])

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return report?.rows ?? []

    return (report?.rows ?? []).filter((row) =>
      [row.customerName, row.phone ?? ''].join(' ').toLowerCase().includes(term),
    )
  }, [report?.rows, search])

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

  const handleExport = () => {
    downloadCsv(
      'laporan-piutang.csv',
      ['Pelanggan', 'Telepon', 'Limit', 'Outstanding', 'Available', 'Utilization %', 'Transaksi Terakhir'],
      exportRows,
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Piutang"
        description="Pantau saldo piutang, batas kredit, dan pelanggan yang berisiko."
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
