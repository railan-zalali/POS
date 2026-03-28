'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { ArrowLeft, Download, ExternalLink, FileText, Printer, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader, StatusBadge } from '@/components/shared'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGRN, type GRNWithItems } from '@/hooks/useGRN'
import { useSettings } from '@/hooks/useSettings'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { createClient } from '@/lib/supabase/client'
import { GRNTemplate } from '@/lib/pdf/GRNTemplate'
import { buildGRNPdfData } from '@/lib/pdf/purchaseDocuments'
import { downloadPdfDocument } from '@/lib/pdf/download'
import { toast } from 'sonner'

function formatQuantity(value: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value)
}

export function GRNDetail() {
  const params = useParams<{ id: string }>()
  const { getGRN } = useGRN()
  const { storeName, storeAddress, storePhone } = useSettings()

  const grnId = useMemo(() => {
    const raw = params?.id
    if (Array.isArray(raw)) return raw[0] ?? ''
    return raw ?? ''
  }, [params?.id])

  const [grn, setGrn] = useState<GRNWithItems | null>(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [proofLoading, setProofLoading] = useState(false)
  const [proofLinks, setProofLinks] = useState<Array<{ path: string; url: string | null }>>([])

  const loadGRN = useCallback(async () => {
    if (!grnId) return

    setPageLoading(true)
    setPageError(null)

    try {
      const data = await getGRN(grnId)
      if (!data) {
        setGrn(null)
        setPageError('GRN tidak ditemukan atau Anda tidak memiliki akses.')
        return
      }

      setGrn(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat detail GRN'
      setPageError(message)
      setGrn(null)
    } finally {
      setPageLoading(false)
    }
  }, [getGRN, grnId])

  useEffect(() => {
    void loadGRN()
  }, [loadGRN])

  useEffect(() => {
    const loadProofLinks = async () => {
      if (!grn?.proof_urls?.length) {
        setProofLinks([])
        return
      }

      setProofLoading(true)
      try {
        const supabase = createClient()
        const results = await Promise.all(
          grn.proof_urls.map(async (path) => {
            const { data, error } = await supabase.storage
              .from('grn-proofs')
              .createSignedUrl(path, 60 * 60)

            if (error || !data?.signedUrl) {
              return { path, url: null }
            }

            return { path, url: data.signedUrl }
          }),
        )

        setProofLinks(results)
      } finally {
        setProofLoading(false)
      }
    }

    void loadProofLinks()
  }, [grn?.proof_urls])

  const summary = useMemo(() => {
    if (!grn) return null

    const totalQty = grn.grn_items.reduce((sum, item) => sum + (item.quantity_received ?? 0), 0)
    const batchCount = grn.grn_items.length

    return {
      totalQty,
      batchCount,
      itemCount: grn.grn_items.length,
    }
  }, [grn])

  const pdfData = useMemo(() => {
    if (!grn) return null

    return buildGRNPdfData(grn, {
      name: storeName,
      address: storeAddress,
      phone: storePhone,
    })
  }, [grn, storeAddress, storeName, storePhone])

  const handleDownloadPdf = async () => {
    if (!grn || !pdfData) return

    setDownloadingPdf(true)
    try {
      await downloadPdfDocument(
        <GRNTemplate data={pdfData} />,
        `${grn.grn_number}.pdf`,
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat PDF GRN'
      toast.error(message)
    } finally {
      setDownloadingPdf(false)
    }
  }

  if (pageLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-80 rounded-xl bg-muted animate-pulse" />
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
          <div className="h-28 rounded-2xl bg-muted animate-pulse" />
        </div>
        <div className="h-[520px] rounded-2xl bg-muted animate-pulse" />
      </div>
    )
  }

  if (pageError) {
    return (
      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle>Detail GRN</CardTitle>
          <CardDescription>Terjadi masalah saat memuat GRN ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            {pageError}
          </div>
          <Button asChild variant="outline">
            <Link href="/purchases/receipts">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke daftar
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!grn) return null

  return (
    <div className="space-y-6">
      <PageHeader
        title={grn.grn_number}
        description={`PO: ${grn.po_number ?? '-'} | Supplier: ${grn.supplier_name ?? '-'} | Tanggal: ${formatDate(grn.received_date)}`}
        backHref="/purchases/receipts"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={downloadingPdf}>
              <Download className="mr-2 h-4 w-4" />
              {downloadingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF'}
            </Button>
            {grn.po_id && (
              <Button asChild variant="outline">
                <Link href={`/purchases/orders/${grn.po_id}`}>
                  <FileText className="mr-2 h-4 w-4" />
                  Lihat PO
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total GRN</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(grn.total_amount ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle className="text-2xl">
              <StatusBadge status={grn.status ?? 'complete'} />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Total qty</CardDescription>
            <CardTitle className="text-2xl">{formatQuantity(summary?.totalQty ?? 0)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Bukti</CardDescription>
            <CardTitle className="text-2xl">{grn.proof_urls?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Item GRN</CardTitle>
            <CardDescription>Detail barang yang diterima, batch, dan expiry date.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-hidden rounded-b-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Produk</TableHead>
                    <TableHead>Satuan</TableHead>
                    <TableHead className="text-right">Qty Order</TableHead>
                    <TableHead className="text-right">Qty Terima</TableHead>
                    <TableHead>No. Batch</TableHead>
                    <TableHead>Expired</TableHead>
                    <TableHead className="text-right">Harga</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grn.grn_items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="align-top">
                        <div className="space-y-1">
                          <p className="font-medium">{item.product_name ?? '-'}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {item.product_id}
                          </p>
                          {item.notes && (
                            <p className="text-xs text-muted-foreground">{item.notes}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="align-top">{item.unit_name ?? '-'}</TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatQuantity(item.quantity_ordered ?? 0)}
                      </TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatQuantity(item.quantity_received ?? 0)}
                      </TableCell>
                      <TableCell className="align-top">{item.batch_number ?? '-'}</TableCell>
                      <TableCell className="align-top">{formatDate(item.expire_date)}</TableCell>
                      <TableCell className="align-top text-right tabular-nums">
                        {formatCurrency(item.unit_price ?? 0)}
                      </TableCell>
                      <TableCell className="align-top text-right font-semibold tabular-nums">
                        {formatCurrency(item.subtotal ?? 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Ringkasan</CardTitle>
              <CardDescription>Informasi utama penerimaan barang.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Supplier</p>
                  <p className="mt-1 font-semibold">{grn.supplier_name ?? '-'}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">PO terkait</p>
                  <p className="mt-1 font-semibold">{grn.po_number ?? '-'}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Item</p>
                  <p className="mt-1 font-semibold">{summary?.itemCount ?? 0}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Batch</p>
                  <p className="mt-1 font-semibold">{summary?.batchCount ?? 0}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm text-primary">
                {grn.notes ?? 'Tidak ada catatan tambahan pada GRN ini.'}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Bukti Penerimaan</CardTitle>
              <CardDescription>Daftar file yang dilampirkan saat pembuatan GRN.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-6">
              {proofLoading ? (
                <p className="text-sm text-muted-foreground">Memuat tautan bukti...</p>
              ) : (grn.proof_urls ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Tidak ada bukti yang diunggah.</p>
              ) : (
                proofLinks.map((proof) => (
                  <div
                    key={proof.path}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{proof.path.split('/').pop() ?? proof.path}</p>
                      <p className="break-all text-xs text-muted-foreground">{proof.path}</p>
                    </div>
                    {proof.url ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={proof.url} target="_blank" rel="noreferrer">
                          <ExternalLink className="mr-2 h-4 w-4" />
                          Buka
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Tidak dapat membuka</span>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <RefreshCw className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Audit stok</p>
                  <p className="text-sm text-muted-foreground">
                    GRN ini akan muncul sebagai purchase_in pada riwayat pergerakan stok.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
