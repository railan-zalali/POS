'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useDropzone } from 'react-dropzone'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader } from '@/components/shared'
import { toast } from 'sonner'
import { Upload, FilePlus2, X, PackageCheck } from 'lucide-react'

import { usePurchases } from '@/hooks/usePurchases'
import { useGRN } from '@/hooks/useGRN'
import { usePermissions } from '@/hooks/usePermissions'
import { useAuthStore } from '@/stores/authStore'
import { createClient } from '@/lib/supabase/client'
import type { GRNDraftItem } from '@/types/app'
import { formatCurrency } from '@/lib/utils/currency'
import { getDefaultPurchaseDate } from '@/lib/utils/purchase'
import { GRNItemsTable } from './GRNItemsTable'

function calcSubtotal(quantity: number, unitPrice: number): number {
  return Math.max(0, quantity * unitPrice)
}

export function GRNWorkspace() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const poParam = searchParams?.get('po') ?? ''

  const supabase = createClient()
  const { getOpenPOs, getPurchaseOrder } = usePurchases()
  const { createGRN, isLoading: grnLoading } = useGRN()
  const { canCreate } = usePermissions()
  const { profile } = useAuthStore()

  const [openPOs, setOpenPOs] = useState<Array<{ id: string; po_number: string; supplier_name: string }>>([])
  const [selectedPOId, setSelectedPOId] = useState(poParam)
  const [selectedPO, setSelectedPO] = useState<Awaited<ReturnType<typeof getPurchaseOrder>>>(null)
  const [draftItems, setDraftItems] = useState<GRNDraftItem[]>([])
  const [receivedDate, setReceivedDate] = useState(getDefaultPurchaseDate())
  const [notes, setNotes] = useState('')
  const [proofUrls, setProofUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    const loadOpenPOs = async () => {
      const rows = await getOpenPOs()
      setOpenPOs(
        rows.map((row) => ({
          id: row.id,
          po_number: row.po_number,
          supplier_name: row.supplier_name ?? 'Supplier',
        })),
      )

      if (!selectedPOId && rows[0]?.id) {
        setSelectedPOId(rows[0].id)
      }
    }

    loadOpenPOs()
  }, [getOpenPOs, selectedPOId])

  useEffect(() => {
    const loadPO = async () => {
      if (!selectedPOId) {
        setSelectedPO(null)
        setDraftItems([])
        return
      }

      const data = await getPurchaseOrder(selectedPOId)
      setSelectedPO(data)

      if (!data) {
        setDraftItems([])
        return
      }

      setDraftItems(
        data.purchase_order_items.map((item) => {
          const remaining = Math.max(
            (item.quantity_ordered ?? 0) - (item.quantity_received ?? 0),
            0,
          )

          return {
            productId: item.product_id,
            productCode: item.product_code ?? '',
            productName: item.product_name ?? 'Produk',
            supplierId: data.supplier_id,
            supplierName: data.supplier_name ?? 'Supplier',
            unitId: item.unit_id ?? '',
            unitName: item.unit_name ?? 'unit',
            quantityOrdered: item.quantity_ordered ?? 0,
            quantityReceived: remaining > 0 ? remaining : item.quantity_ordered ?? 0,
            unitPrice: item.unit_price ?? 0,
            subtotal: calcSubtotal(
              remaining > 0 ? remaining : item.quantity_ordered ?? 0,
              item.unit_price ?? 0,
            ),
            notes: item.notes ?? '',
            poItemId: item.id,
            batchNumber: '',
            expireDate: '',
          }
        }),
      )
    }

    loadPO()
  }, [getPurchaseOrder, selectedPOId])

  const supplierLabel = selectedPO?.supplier_name ?? 'Belum dipilih'
  const poNumber = selectedPO?.po_number ?? '-'

  const totalOrdered = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.quantityOrdered, 0),
    [draftItems],
  )
  const totalReceived = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.quantityReceived, 0),
    [draftItems],
  )
  const totalValue = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.subtotal, 0),
    [draftItems],
  )

  const changeItem = (id: string, next: Partial<GRNDraftItem>) => {
    setDraftItems((current) =>
      current.map((item) => {
        if (item.productId !== id) return item

        const merged: GRNDraftItem = {
          ...item,
          ...next,
        }

        merged.subtotal = calcSubtotal(merged.quantityReceived, merged.unitPrice)
        return merged
      }),
    )
  }

  const removeItem = (id: string) => {
    setDraftItems((current) => current.filter((item) => item.productId !== id))
  }

  const uploadProofs = async (files: File[]) => {
    setUploading(true)
    try {
      if (!profile?.id) {
        throw new Error('Profil pengguna belum siap')
      }

      const uploaded: string[] = []

      for (const file of files) {
        const ext = file.name.split('.').pop() ?? 'dat'
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        const path = `${profile.id}/grn/${fileName}`

        const { error } = await supabase.storage.from('grn-proofs').upload(path, file, {
          upsert: false,
        })

        if (error) {
          throw new Error(error.message)
        }

        uploaded.push(path)
      }

      setProofUrls((current) => [...current, ...uploaded])
      toast.success(`${uploaded.length} file bukti berhasil diunggah`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal mengunggah bukti penerimaan'
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'application/pdf': ['.pdf'],
    },
    multiple: true,
    onDrop: (acceptedFiles) => {
      void uploadProofs(acceptedFiles)
    },
    disabled: grnLoading || uploading || !profile?.id,
  })

  const handleSave = async () => {
    if (!canCreate('purchases')) {
      toast.error('Anda tidak memiliki izin untuk membuat GRN.')
      return
    }

    if (!profile?.id) {
      toast.error('Profil pengguna belum siap.')
      return
    }

    if (!selectedPO || draftItems.length === 0) {
      toast.error('Pilih PO terlebih dahulu.')
      return
    }

    const itemsToSave = draftItems.filter((item) => item.quantityReceived > 0)

    if (itemsToSave.length === 0) {
      toast.error('Minimal satu item harus diterima lebih dari 0.')
      return
    }

    const saveTotalValue = itemsToSave.reduce((sum, item) => sum + item.subtotal, 0)

    const result = await createGRN({
      poId: selectedPO.id,
      poNumber: selectedPO.po_number,
      supplierId: selectedPO.supplier_id,
      supplierName: selectedPO.supplier_name ?? 'Supplier',
      receivedDate,
      items: itemsToSave.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode,
        unitId: item.unitId,
        unitName: item.unitName,
        quantityOrdered: item.quantityOrdered,
        quantityReceived: item.quantityReceived,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        batchNumber: item.batchNumber || undefined,
        expireDate: item.expireDate || undefined,
        notes: item.notes || undefined,
        poItemId: item.poItemId,
      })),
      totalAmount: saveTotalValue,
      notes: notes || undefined,
      receivedBy: profile.id,
      proofUrls,
    })

    if (!result) {
      toast.error('Gagal menyimpan GRN. Periksa kembali item dan koneksi Anda.')
      return
    }

    toast.success(`GRN ${result.grnNumber} berhasil dibuat.`)
    router.push(`/purchases/receipts/${result.id}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buat GRN Baru"
        description="Pilih PO, sesuaikan jumlah diterima, lalu simpan penerimaan barang."
        backHref="/purchases/receipts"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {draftItems.length} item
            </Badge>
            <Button onClick={handleSave} disabled={grnLoading || !selectedPO}>
              Simpan GRN
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">PO terpilih</p>
            <p className="text-2xl font-semibold">{poNumber}</p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">Supplier</p>
            <p className="text-lg font-semibold">{supplierLabel}</p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">Total nilai GRN</p>
            <p className="text-2xl font-semibold">{formatCurrency(totalValue)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Pilih Purchase Order</label>
                <select
                  value={selectedPOId}
                  onChange={(event) => setSelectedPOId(event.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Pilih PO</option>
                  {openPOs.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.po_number} - {po.supplier_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nomor GRN</label>
                  <Input value="Auto generated saat simpan" disabled />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tanggal terima</label>
                  <Input
                    type="date"
                    value={receivedDate}
                    onChange={(event) => setReceivedDate(event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Catatan umum</label>
                <Textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  placeholder="Catatan umum penerimaan barang"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">Bukti Penerimaan</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload foto atau PDF bukti penerimaan barang.
                  </p>
                </div>
                <Badge variant="outline" className="rounded-full px-3 py-1">
                  {proofUrls.length} file
                </Badge>
              </div>

              <div
                {...getRootProps()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">
                  {isDragActive ? 'Lepaskan file di sini' : 'Seret file atau klik untuk upload'}
                </p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, PDF. File disimpan ke bucket `grn-proofs`.
                </p>
              </div>

              {proofUrls.length > 0 && (
                <div className="space-y-2">
                  {proofUrls.map((path) => (
                    <div
                      key={path}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FilePlus2 className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{path}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setProofUrls((current) => current.filter((value) => value !== path))}
                      >
                        <X className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-4">
              <div className="flex items-center gap-3">
                <PackageCheck className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="text-base font-semibold">Status PO</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedPO ? selectedPO.status : 'Pilih PO untuk melihat status'}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm text-primary">
                GRN ini akan memperbarui batch stok, stock movement, dan status PO secara otomatis saat disimpan.
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <GRNItemsTable
            items={draftItems}
            onChangeItem={changeItem}
            onRemoveItem={removeItem}
            disabled={grnLoading}
          />

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="border-border/70 shadow-sm">
              <CardContent className="space-y-1 p-4">
                <p className="text-xs text-muted-foreground">Qty PO</p>
                <p className="text-2xl font-semibold">{totalOrdered}</p>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-sm">
              <CardContent className="space-y-1 p-4">
                <p className="text-xs text-muted-foreground">Qty diterima</p>
                <p className="text-2xl font-semibold">{totalReceived}</p>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-sm">
              <CardContent className="space-y-1 p-4">
                <p className="text-xs text-muted-foreground">Sisa</p>
                <p className="text-2xl font-semibold">{Math.max(totalOrdered - totalReceived, 0)}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
