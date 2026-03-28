'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileSpreadsheet, FileText, RefreshCw, ArrowUpDown, Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DateRangePicker } from '@/components/shared'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared'
import { MetricCard, SectionCard, SimpleTable } from './ReportWidgets'
import { useStockMovements, type StockMovementType } from '@/hooks/useStockMovements'
import { formatDateTime } from '@/lib/utils/date'
import {
  exportTableCsv,
  exportTablePdf,
  exportTablePrint,
  exportTableXlsx,
} from '@/lib/utils/report-export'
import { toast } from 'sonner'

const MOVEMENT_OPTIONS = [
  { value: 'purchase_in', label: 'Purchase In' },
  { value: 'sale_out', label: 'Sale Out' },
  { value: 'adjustment_in', label: 'Adjustment In' },
  { value: 'adjustment_out', label: 'Adjustment Out' },
  { value: 'return_in', label: 'Return In' },
  { value: 'return_out', label: 'Return Out' },
]

const REFERENCE_OPTIONS = [
  { value: 'grn', label: 'GRN' },
  { value: 'sale', label: 'Sale' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'return', label: 'Return' },
]

export function StockMovementsView() {
  const { fetchMovements, inboundMovements, outboundMovements, movements, totalCount } = useStockMovements()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [movementType, setMovementType] = useState<StockMovementType | ''>('')
  const [referenceType, setReferenceType] = useState('')
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>(undefined)

  const loadMovements = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      await fetchMovements({
        movementType: movementType || undefined,
        referenceType: referenceType || undefined,
        dateRange,
        page: 1,
        pageSize: 100,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat pergerakan stok'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [dateRange, fetchMovements, movementType, referenceType])

  useEffect(() => {
    void loadMovements()
  }, [loadMovements])

  const rows = useMemo(
    () =>
      movements.map((row) => [
        formatDateTime(row.created_at),
        row.product_name ?? row.products?.name ?? '-',
        row.movement_type ?? '-',
        row.quantity ?? 0,
        row.stock_before ?? 0,
        row.stock_after ?? 0,
        row.product_batches?.batch_number ?? '-',
        row.reference_number ?? row.reference_id ?? '-',
      ]),
    [movements],
  )

  const exportRows = useMemo(
    () =>
      movements.map((row) => [
        row.created_at,
        row.product_name ?? row.products?.name ?? '-',
        row.movement_type ?? '-',
        row.quantity ?? 0,
        row.stock_before ?? 0,
        row.stock_after ?? 0,
        row.product_batches?.batch_number ?? '-',
        row.reference_number ?? row.reference_id ?? '-',
      ]),
    [movements],
  )

  const reportExport = useMemo(
    () => ({
      filenameBase: 'pergerakan-stok',
      sheetName: 'MutasiStok',
      title: 'Pergerakan Stok',
      subtitle: 'Pantau semua mutasi masuk/keluar stok dari pembelian, penjualan, dan penyesuaian.',
      generatedAt: new Date().toLocaleString('id-ID'),
      generatedBy: 'System',
      storeName: 'Toko Tani Makmur',
      storeAddress: '-',
      headers: ['Waktu', 'Produk', 'Tipe', 'Qty', 'Before', 'After', 'Batch', 'Referensi'],
      rows: exportRows,
      summary: [
        { label: 'Mutasi masuk', value: String(inboundMovements.length) },
        { label: 'Mutasi keluar', value: String(outboundMovements.length) },
        {
          label: 'Net movement',
          value: String(
            inboundMovements.reduce((sum, row) => sum + (row.quantity ?? 0), 0) -
              outboundMovements.reduce((sum, row) => sum + (row.quantity ?? 0), 0),
          ),
        },
        { label: 'Total mutasi', value: String(totalCount) },
      ],
    }),
    [exportRows, inboundMovements, outboundMovements, totalCount],
  )

  const handleExportCsv = () => exportTableCsv(reportExport)
  const handleExportXlsx = () => void exportTableXlsx(reportExport)
  const handleExportPdf = () => void exportTablePdf(reportExport)
  const handlePrint = () => exportTablePrint(reportExport)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pergerakan Stok"
        description="Pantau semua mutasi masuk/keluar stok dari pembelian, penjualan, dan penyesuaian."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={loadMovements} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleExportCsv} disabled={movements.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={handleExportXlsx} disabled={movements.length === 0}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Excel
            </Button>
            <Button variant="outline" onClick={handleExportPdf} disabled={movements.length === 0}>
              <FileText className="mr-2 h-4 w-4" />
              PDF
            </Button>
            <Button variant="outline" onClick={handlePrint} disabled={movements.length === 0}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        }
      />

      <Card className="border-border/70 shadow-sm">
        <CardContent className="grid gap-4 p-4 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="mb-2 block text-sm font-medium">Rentang tanggal</label>
            <DateRangePicker value={dateRange} onChange={(range) => setDateRange(range)} />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Tipe mutasi</label>
            <Select
              value={movementType || 'all'}
              onValueChange={(value) =>
                setMovementType(value === 'all' ? '' : (value as StockMovementType))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Semua tipe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua tipe</SelectItem>
                {MOVEMENT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Referensi</label>
            <Select value={referenceType || 'all'} onValueChange={(value) => setReferenceType(value === 'all' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="Semua referensi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua referensi</SelectItem>
                {REFERENCE_OPTIONS.map((option) => (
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
        <MetricCard label="Mutasi masuk" value={String(inboundMovements.length)} icon={<ArrowUpDown className="h-4 w-4 text-primary" />} />
        <MetricCard label="Mutasi keluar" value={String(outboundMovements.length)} description="Penjualan dan pengeluaran stok" />
        <MetricCard label="Net movement" value={String(inboundMovements.reduce((sum, row) => sum + (row.quantity ?? 0), 0) - outboundMovements.reduce((sum, row) => sum + (row.quantity ?? 0), 0))} />
        <MetricCard label="Total mutasi" value={String(totalCount)} description="Hasil pada filter saat ini" />
      </div>

      <SectionCard title="Detail Mutasi" description="Riwayat lengkap pergerakan stok.">
        <SimpleTable
          headers={['Waktu', 'Produk', 'Tipe', 'Qty', 'Before', 'After', 'Batch', 'Referensi']}
          rows={rows}
          isLoading={loading}
          emptyTitle="Tidak ada mutasi"
          emptyDescription="Belum ada data pergerakan stok pada filter yang dipilih."
        />
      </SectionCard>
    </div>
  )
}
