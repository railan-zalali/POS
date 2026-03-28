'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Download, RefreshCw, ClipboardCheck } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, PageHeader, StatusBadge } from '@/components/shared'
import { useStockOpname, type StockOpnameWithItems } from '@/hooks/useStockOpname'
import { downloadCsv } from '@/lib/utils/export'
import { formatDate, formatDateTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils'

function getDifference(item: StockOpnameWithItems['stock_opname_items'][number]) {
  return Number(item.actual_stock ?? 0) - Number(item.system_stock ?? 0)
}

function renderStatus(status: string | null | undefined) {
  if (status === 'approved') {
    return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Disetujui</Badge>
  }
  return <StatusBadge status={status ?? 'draft'} />
}

export function StockOpnameDetail() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { getStockOpname } = useStockOpname()

  const [opname, setOpname] = useState<StockOpnameWithItems | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const opnameId = useMemo(() => {
    const raw = params?.id
    if (Array.isArray(raw)) return raw[0] ?? ''
    return raw ?? ''
  }, [params?.id])

  const refresh = async () => {
    if (!opnameId) return

    setIsLoading(true)
    setError(null)

    const result = await getStockOpname(opnameId)
    if (!result) {
      setError('Opname tidak ditemukan atau gagal dimuat.')
      setOpname(null)
    } else {
      setOpname(result)
    }

    setIsLoading(false)
  }

  useEffect(() => {
    let active = true

    const run = async () => {
      if (!opnameId) return

      setIsLoading(true)
      setError(null)

      const result = await getStockOpname(opnameId)
      if (!active) return

      if (!result) {
        setError('Opname tidak ditemukan atau gagal dimuat.')
        setOpname(null)
      } else {
        setOpname(result)
      }

      setIsLoading(false)
    }

    void run()

    return () => {
      active = false
    }
  }, [getStockOpname, opnameId])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const summary = useMemo(() => {
    const items = opname?.stock_opname_items ?? []
    const totalDifference = items.reduce((sum, item) => sum + getDifference(item), 0)
    const surplus = items.reduce((sum, item) => sum + Math.max(0, getDifference(item)), 0)
    const deficit = items.reduce((sum, item) => sum + Math.abs(Math.min(0, getDifference(item))), 0)
    return {
      totalItems: items.length,
      totalDifference,
      surplus,
      deficit,
    }
  }, [opname])

  const exportCsv = () => {
    if (!opname) return
    downloadCsv(
      `${opname.opname_number}.csv`,
      ['Produk', 'Kode', 'Sistem', 'Aktual', 'Selisih', 'Catatan'],
      opname.stock_opname_items.map((item) => [
        item.products?.name ?? '-',
        item.products?.code ?? '-',
        Number(item.system_stock ?? 0),
        Number(item.actual_stock ?? 0),
        getDifference(item),
        item.notes ?? '',
      ]),
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Stok Opname" description="Memuat data opname..." backHref="/stock/opname" />
        <div className="h-96 rounded-2xl border border-border/70 bg-muted/30" />
      </div>
    )
  }

  if (!opname) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Stok Opname" backHref="/stock/opname" />
        <EmptyState
          icon={ClipboardCheck}
          title="Opname tidak ditemukan"
          description="Data opname tidak tersedia atau sudah dihapus."
          action={{ label: 'Kembali ke daftar', onClick: () => router.push('/stock/opname') }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={opname.opname_number}
        description="Ringkasan sesi opname, selisih stok, dan perubahan yang sudah diterapkan."
        backHref="/stock/opname"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => void refresh()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" />
              CSV
            </Button>
            {renderStatus(opname.status)}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Tanggal opname</CardDescription>
            <CardTitle className="text-2xl">{formatDate(opname.opname_date)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total item</CardDescription>
            <CardTitle className="text-2xl">{summary.totalItems}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Surplus</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">{summary.surplus.toFixed(0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Defisit</CardDescription>
            <CardTitle className="text-2xl text-red-600">{summary.deficit.toFixed(0)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.9fr)]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Item Opname</CardTitle>
            <CardDescription>Perbandingan stok sistem dengan hasil hitung fisik.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="overflow-hidden rounded-2xl border border-border">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Produk</TableHead>
                    <TableHead>Sistem</TableHead>
                    <TableHead>Aktual</TableHead>
                    <TableHead className="text-right">Selisih</TableHead>
                    <TableHead>Catatan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {opname.stock_opname_items.map((item) => {
                    const diff = getDifference(item)
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="font-medium">{item.products?.name ?? '-'}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.products?.code ?? '-'} {item.units?.name ? `• ${item.units.name}` : ''}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{Number(item.system_stock ?? 0).toFixed(0)}</TableCell>
                        <TableCell>{Number(item.actual_stock ?? 0).toFixed(0)}</TableCell>
                        <TableCell className={cn('text-right font-medium', diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                          {diff > 0 ? '+' : ''}
                          {diff.toFixed(0)}
                        </TableCell>
                        <TableCell>{item.notes ?? '-'}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-gradient-to-br from-background to-muted/30 shadow-sm">
          <CardHeader>
            <CardTitle>Info Sesi</CardTitle>
            <CardDescription>Metadata dan ringkasan opname.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-border/70 bg-background p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Catatan</p>
              <p className="mt-1 text-sm">{opname.notes || 'Tidak ada catatan.'}</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Dibuat oleh</span>
                <span className="font-medium">
                  {opname.created_by_profile?.full_name || opname.created_by || '-'}
                </span>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Disetujui oleh</span>
                <span className="font-medium">
                  {opname.approved_by_profile?.full_name || opname.approved_by || '-'}
                </span>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Dibuat</span>
                <span className="font-medium">{formatDateTime(opname.created_at)}</span>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Diperbarui</span>
                <span className="font-medium">{formatDateTime(opname.updated_at)}</span>
              </div>
            </div>
            <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Selisih bersih</p>
              <p className="mt-1">
                {summary.totalDifference > 0 ? '+' : ''}
                {summary.totalDifference.toFixed(0)} unit
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
