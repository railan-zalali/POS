'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CalendarDays,
  PackageSearch,
  Save,
  ShieldAlert,
  Store,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader, StatusBadge } from '@/components/shared'
import { useProducts, type ProductWithRelations } from '@/hooks/useProducts'
import { usePermissions } from '@/hooks/usePermissions'
import { usePurchases, type PurchaseOrderWithItems } from '@/hooks/usePurchases'
import { useAuthStore } from '@/stores/authStore'
import type { PurchaseDraftItem } from '@/types/app'
import { calcItemSubtotal, getDefaultPurchaseDate } from '@/lib/utils/purchase'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { toast } from 'sonner'

import { PurchaseItemsTable } from './PurchaseItemsTable'
import { PurchaseProductSelector } from './PurchaseProductSelector'

function pickSupplier(product: ProductWithRelations): {
  supplierId: string
  supplierName: string
} | null {
  const primary = product.product_suppliers.find((supplier) => supplier.is_primary)
  const fallback = product.product_suppliers[0]
  const chosen = primary ?? fallback

  if (!chosen) return null

  return {
    supplierId: chosen.supplier_id,
    supplierName: chosen.suppliers?.name ?? 'Supplier',
  }
}

function getUnit(product: ProductWithRelations): {
  unitId: string
  unitName: string
  price: number
} | null {
  const selected =
    product.product_units.find((unit) => unit.is_purchase_unit) ??
    product.product_units.find((unit) => unit.is_base_unit) ??
    product.product_units[0]

  if (!selected) return null

  return {
    unitId: selected.unit_id,
    unitName: selected.units?.name ?? 'unit',
    price:
      selected.purchase_price ??
      product.product_suppliers.find((supplier) => supplier.is_primary)?.purchase_price ??
      product.purchase_price ??
      0,
  }
}

function mapPurchaseOrderToDraftItems(
  purchaseOrder: PurchaseOrderWithItems,
): PurchaseDraftItem[] {
  const supplierName = purchaseOrder.supplier_name ?? purchaseOrder.supplier_profile?.name ?? 'Supplier'

  return purchaseOrder.purchase_order_items.map((item) => ({
    productId: item.product_id,
    productCode: item.product_code ?? '-',
    productName: item.product_name ?? '-',
    supplierId: purchaseOrder.supplier_id,
    supplierName,
    unitId: item.unit_id ?? '',
    unitName: item.unit_name ?? 'unit',
    quantityOrdered: Number(item.quantity_ordered ?? 0),
    unitPrice: Number(item.unit_price ?? 0),
    subtotal: Number(item.subtotal ?? 0),
    notes: item.notes ?? '',
    imageUrl: null,
    productStock: undefined,
  }))
}

export function PurchaseOrderEditWorkspace() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { products, isLoading: productsLoading } = useProducts()
  const { getPurchaseOrder, updatePurchaseOrderDraft } = usePurchases()
  const { canEdit } = usePermissions()
  const { profile } = useAuthStore()

  const poId = useMemo(() => {
    const raw = params?.id
    if (Array.isArray(raw)) return raw[0] ?? ''
    return raw ?? ''
  }, [params?.id])

  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrderWithItems | null>(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [orderDate, setOrderDate] = useState(getDefaultPurchaseDate())
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [notes, setNotes] = useState('')
  const [draftItems, setDraftItems] = useState<PurchaseDraftItem[]>([])
  const hydratedRef = useRef(false)

  const loadPurchaseOrder = useCallback(async () => {
    if (!poId) {
      setPageLoading(false)
      setPageError('ID purchase order tidak valid.')
      return
    }

    setPageLoading(true)
    setPageError(null)
    hydratedRef.current = false

    try {
      const data = await getPurchaseOrder(poId)

      if (!data) {
        setPurchaseOrder(null)
        setPageError('Purchase order tidak ditemukan atau Anda tidak memiliki akses.')
        return
      }

      if (data.status !== 'draft') {
        setPurchaseOrder(data)
        setPageError('Hanya PO berstatus draft yang bisa diedit.')
        return
      }

      setPurchaseOrder(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat PO draft'
      setPageError(message)
      setPurchaseOrder(null)
    } finally {
      setPageLoading(false)
    }
    }, [getPurchaseOrder, poId])

  useEffect(() => {
    void loadPurchaseOrder()
  }, [loadPurchaseOrder])

  useEffect(() => {
    if (!purchaseOrder || hydratedRef.current) return

    setOrderDate(purchaseOrder.order_date ?? getDefaultPurchaseDate())
    setExpectedDeliveryDate(purchaseOrder.expected_delivery_date ?? '')
    setNotes(purchaseOrder.notes ?? '')
    setDraftItems(mapPurchaseOrderToDraftItems(purchaseOrder))
    hydratedRef.current = true
  }, [purchaseOrder])

  const addProducts = useCallback(
    (selectedProducts: ProductWithRelations[]) => {
      if (!purchaseOrder) return

      setDraftItems((current) => {
        const next = [...current]

        for (const product of selectedProducts) {
          if (next.some((item) => item.productId === product.id)) continue

          const supplier = pickSupplier(product)
          const unit = getUnit(product)
          if (!supplier || !unit) continue
          if (supplier.supplierId !== purchaseOrder.supplier_id) continue

          const quantityOrdered = 1
          const unitPrice = unit.price

          next.push({
            productId: product.id,
            productCode: product.code,
            productName: product.name,
            supplierId: supplier.supplierId,
            supplierName: supplier.supplierName,
            unitId: unit.unitId,
            unitName: unit.unitName,
            quantityOrdered,
            unitPrice,
            subtotal: calcItemSubtotal(quantityOrdered, unitPrice),
            notes: '',
            imageUrl: product.image_urls?.[0] ?? null,
            productStock: product.current_stock ?? 0,
          })
        }

        return next
      })
    },
    [purchaseOrder],
  )

  const changeItem = useCallback((id: string, next: Partial<PurchaseDraftItem>) => {
    setDraftItems((current) =>
      current.map((item) => {
        if (item.productId !== id) return item

        const merged: PurchaseDraftItem = {
          ...item,
          ...next,
        }

        merged.subtotal = calcItemSubtotal(merged.quantityOrdered, merged.unitPrice)
        return merged
      }),
    )
  }, [])

  const removeItem = useCallback((id: string) => {
    setDraftItems((current) => current.filter((item) => item.productId !== id))
  }, [])

  const subtotal = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.subtotal, 0),
    [draftItems],
  )

  const canSave = Boolean(
    purchaseOrder &&
      purchaseOrder.status === 'draft' &&
      canEdit('purchases') &&
      profile?.id,
  )

  const handleSave = async () => {
    if (!purchaseOrder) return

    if (!canEdit('purchases')) {
      toast.error('Anda tidak memiliki izin untuk mengedit PO.')
      return
    }

    if (!profile?.id) {
      toast.error('Profil pengguna belum siap.')
      return
    }

    if (purchaseOrder.status !== 'draft') {
      toast.error('Hanya PO draft yang bisa diedit.')
      return
    }

    if (draftItems.length === 0) {
      toast.error('Tambahkan minimal satu item PO.')
      return
    }

    if (draftItems.some((item) => item.quantityOrdered <= 0 || item.unitPrice < 0)) {
      toast.error('Qty dan harga item harus lebih besar dari nol.')
      return
    }

    setSaving(true)
    try {
      const result = await updatePurchaseOrderDraft({
        poId: purchaseOrder.id,
        supplierId: purchaseOrder.supplier_id,
        supplierName:
          purchaseOrder.supplier_name ?? purchaseOrder.supplier_profile?.name ?? 'Supplier',
        supplierCode: undefined,
        orderDate,
        expectedDeliveryDate: expectedDeliveryDate || undefined,
        items: draftItems.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          productCode: item.productCode,
          unitId: item.unitId,
          unitName: item.unitName,
          quantityOrdered: item.quantityOrdered,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          notes: item.notes,
        })),
        subtotal,
        taxAmount: 0,
        totalAmount: subtotal,
        notes: notes || undefined,
        updatedBy: profile.id,
      })

      if (!result) {
        toast.error('Gagal menyimpan perubahan PO.')
        return
      }

      toast.success(`PO ${result.poNumber} berhasil diperbarui.`)
      router.push(`/purchases/orders/${result.id}`)
    } finally {
      setSaving(false)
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
          <CardTitle>Edit Purchase Order</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
              {pageError}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href={`/purchases/orders/${poId}`}>Lihat detail PO</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/purchases/orders">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Kembali ke daftar
                </Link>
              </Button>
            </div>
          </CardContent>
      </Card>
    )
  }

  if (!purchaseOrder) return null

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit ${purchaseOrder.po_number}`}
        description="Ubah draft PO, lalu simpan ulang tanpa mengubah nomor dokumen."
        backHref={`/purchases/orders/${purchaseOrder.id}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => router.push(`/purchases/orders/${purchaseOrder.id}`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving || !canSave || draftItems.length === 0}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Nomor PO</CardTitle>
            <p className="text-xl font-semibold">{purchaseOrder.po_number}</p>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Supplier</CardTitle>
            <p className="text-xl font-semibold">{purchaseOrder.supplier_name ?? '-'}</p>
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
            <StatusBadge status={purchaseOrder.status ?? 'draft'} />
          </CardHeader>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Subtotal</CardTitle>
            <p className="text-xl font-semibold">{formatCurrency(subtotal)}</p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tanggal PO</label>
              <Input
                type="date"
                value={orderDate}
                onChange={(event) => setOrderDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Estimasi datang</label>
              <Input
                type="date"
                value={expectedDeliveryDate}
                onChange={(event) => setExpectedDeliveryDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Supplier</label>
              <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-muted/30 px-3 text-sm">
                <Store className="h-4 w-4 text-muted-foreground" />
                <span>{purchaseOrder.supplier_name ?? '-'}</span>
              </div>
            </div>
            <div className="md:col-span-3 space-y-2">
              <label className="text-sm font-medium">Catatan</label>
              <Textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                placeholder="Catatan tambahan untuk PO"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Tambah Produk</h3>
                <p className="text-sm text-muted-foreground">
                  Produk dibatasi hanya dari supplier PO ini agar edit tetap konsisten.
                </p>
              </div>
              <Badge variant="outline" className="w-fit rounded-full px-3 py-1">
                <PackageSearch className="mr-1.5 h-3.5 w-3.5" />
                {draftItems.length} item
              </Badge>
            </div>
          </div>

          <PurchaseProductSelector
            products={products}
            onAddProducts={addProducts}
            disabled={productsLoading || saving || !canSave}
            allowedSupplierId={purchaseOrder.supplier_id}
          />

          <PurchaseItemsTable
            items={draftItems}
            onChangeItem={changeItem}
            onRemoveItem={removeItem}
            disabled={saving}
          />
        </div>

        <div className="space-y-6">
          <Card className="border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Ringkasan Draft</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Tanggal PO</p>
                  <p className="mt-1 font-semibold">{formatDate(orderDate)}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Estimasi datang</p>
                  <p className="mt-1 font-semibold">
                    {expectedDeliveryDate ? formatDate(expectedDeliveryDate) : '-'}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Item aktif</p>
                  <p className="mt-1 font-semibold">{draftItems.length}</p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Total nilai</p>
                  <p className="mt-1 font-semibold">{formatCurrency(subtotal)}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm text-primary">
                Draft PO ini hanya dapat diedit selama status masih <span className="font-semibold">draft</span>.
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <CalendarDays className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Audit perubahan</p>
                  <p className="text-sm text-muted-foreground">
                    Simpan perubahan akan mempertahankan nomor PO yang sama dan mengganti item draft secara utuh.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">Guard status</p>
                  <p className="text-sm text-muted-foreground">
                    Jika PO sudah keluar dari draft, halaman ini akan menolak penyuntingan.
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
