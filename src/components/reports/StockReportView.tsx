'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileSpreadsheet, FileText, Package, RefreshCw, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useReports, type StockReportData } from '@/hooks/useReports'
import { formatCurrency } from '@/lib/utils/currency'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { toast } from 'sonner'

export function StockReportView() {
  const { fetchStockReport } = useReports()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<StockReportData | null>(null)
  const [search, setSearch] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchStockReport()
      setReport(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat laporan stok'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [fetchStockReport])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return report?.rows ?? []

    return (report?.rows ?? []).filter((row) =>
      [row.productName, row.productCode, row.categoryName ?? '', row.unitName ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  }, [report?.rows, search])

  const exportRows = useMemo(
    () =>
      filteredRows.map((row) => [
        row.productCode,
        row.productName,
        row.categoryName ?? '-',
        row.currentStock,
        row.minStock ?? '-',
        row.unitName ?? '-',
        row.purchasePrice ?? 0,
        row.stockValue,
      ]),
    [filteredRows],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'laporan-stok',
      sheetName: 'Stok',
      title: 'Laporan Stok',
      subtitle: 'Pantau stok rendah, nilai persediaan, dan jumlah produk aktif.',
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Kode', 'Produk', 'Kategori', 'Stok', 'Min Stok', 'Unit', 'Harga Beli', 'Nilai Stok'],
      rows: exportRows,
      summary: [
        { label: 'Total produk', value: String(report?.totalProducts ?? 0) },
        { label: 'Stok rendah', value: String(report?.lowStockCount ?? 0) },
        { label: 'Out of stock', value: String(report?.outOfStockCount ?? 0) },
        { label: 'Nilai stok', value: formatCurrency(report?.totalStockValue ?? 0) },
      ],
    }),
    [exportRows, report?.lowStockCount, report?.outOfStockCount, report?.totalProducts, report?.totalStockValue],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Stok"
        description="Pantau stok rendah, nilai persediaan, dan jumlah produk aktif."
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
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kode, nama, kategori, atau unit..." />
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total produk" value={String(report?.totalProducts ?? 0)} icon={<Package className="h-4 w-4 text-primary" />} />
        <MetricCard label="Stok rendah" value={String(report?.lowStockCount ?? 0)} description="Perlu prioritas restock" />
        <MetricCard label="Out of stock" value={String(report?.outOfStockCount ?? 0)} description="Stok habis" />
        <MetricCard label="Nilai stok" value={formatCurrency(report?.totalStockValue ?? 0)} description="Estimasi nilai persediaan" />
      </div>

      <SectionCard title="Detail Stok" description="Daftar stok aktif sesuai pencarian.">
        <SimpleTable
          headers={['Kode', 'Produk', 'Kategori', 'Stok', 'Min', 'Nilai']}
          rows={filteredRows.map((row) => [
            row.productCode,
            <div key={`${row.productId}-name`} className="space-y-1">
              <p className="font-medium">{row.productName}</p>
              <p className="text-xs text-muted-foreground">{row.unitName ?? '-'}</p>
            </div>,
            row.categoryName ?? '-',
            <span key={`${row.productId}-stock`} className={row.isLowStock ? 'font-semibold text-amber-600' : ''}>
              {row.currentStock}
            </span>,
            row.minStock ?? '-',
            formatCurrency(row.stockValue),
          ])}
          isLoading={loading}
          emptyTitle="Tidak ada produk"
          emptyDescription="Tidak ada data stok untuk filter ini."
        />
      </SectionCard>
    </div>
  )
}
