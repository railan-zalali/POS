'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader } from '@/components/shared'
import { toast } from 'sonner'

import { useProducts, type ProductWithRelations } from '@/hooks/useProducts'
import { usePurchases } from '@/hooks/usePurchases'
import { usePermissions } from '@/hooks/usePermissions'
import { useSuppliers } from '@/hooks/useSuppliers'
import { useAuthStore } from '@/stores/authStore'
import type { PurchaseDraftItem } from '@/types/app'
import { formatCurrency } from '@/lib/utils/currency'
import {
  calcItemSubtotal,
  getDefaultPurchaseDate,
  groupPurchaseItemsBySupplier,
} from '@/lib/utils/purchase'
import { PurchaseGroupingPreview } from './PurchaseGroupingPreview'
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

export function PurchaseOrderWorkspace() {
  const router = useRouter()
  const { products, isLoading: productsLoading } = useProducts()
  const { createPurchaseOrder, isLoading: purchaseLoading } = usePurchases()
  const { activeSuppliers } = useSuppliers()
  const { canCreate } = usePermissions()
  const { profile } = useAuthStore()

  const [orderDate, setOrderDate] = useState(getDefaultPurchaseDate())
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [notes, setNotes] = useState('')
  const [draftItems, setDraftItems] = useState<PurchaseDraftItem[]>([])

  const supplierLookup = useMemo(
    () =>
      new Map(
        activeSuppliers.map((supplier) => [
          supplier.id,
          {
            id: supplier.id,
            name: supplier.name,
            code: supplier.code ?? supplier.name,
          },
        ]),
      ),
    [activeSuppliers],
  )

  const groupedPreview = useMemo(
    () => groupPurchaseItemsBySupplier(draftItems, supplierLookup),
    [draftItems, supplierLookup],
  )

  const grandTotal = useMemo(
    () => draftItems.reduce((sum, item) => sum + item.subtotal, 0),
    [draftItems],
  )

  const addProducts = (selectedProducts: ProductWithRelations[]) => {
    setDraftItems((current) => {
      const next = [...current]

      for (const product of selectedProducts) {
        if (next.some((item) => item.productId === product.id)) continue

        const supplier = pickSupplier(product)
        const unit = getUnit(product)
        if (!supplier || !unit) continue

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
  }

  const changeItem = (id: string, next: Partial<PurchaseDraftItem>) => {
    setDraftItems((current) =>
      current.map((item) => {
        if (item.productId !== id) return item

        const merged: PurchaseDraftItem = {
          ...item,
          ...next,
        }

        merged.subtotal = calcItemSubtotal(
          merged.quantityOrdered,
          merged.unitPrice,
        )

        return merged
      }),
    )
  }

  const removeItem = (id: string) => {
    setDraftItems((current) => current.filter((item) => item.productId !== id))
  }

  const handleSave = async () => {
    if (!canCreate('purchases')) {
      toast.error('Anda tidak memiliki izin untuk membuat PO.')
      return
    }

    if (!profile?.id) {
      toast.error('Profil pengguna belum siap.')
      return
    }

    if (draftItems.length === 0) {
      toast.error('Tambahkan minimal satu item PO.')
      return
    }

    const groups = groupedPreview
    const created: Array<{ id: string; poNumber: string; supplierName: string }> = []

    for (const group of groups) {
      const payload = {
        supplierId: group.supplierId,
        supplierName: group.supplierName,
        supplierCode: group.supplierCode,
        orderDate,
        expectedDeliveryDate: expectedDeliveryDate || undefined,
        items: group.items.map((item) => ({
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
        subtotal: group.total,
        taxAmount: 0,
        totalAmount: group.total,
        notes: notes || undefined,
        createdBy: profile.id,
      }

      const result = await createPurchaseOrder(payload)
      if (!result) {
        toast.error(
          `Gagal membuat PO untuk ${group.supplierName}. Periksa koneksi atau data supplier.`,
        )
        return
      }

      created.push({
        ...result,
        supplierName: group.supplierName,
      })
    }

    if (created.length === 1) {
      toast.success(`PO ${created[0].poNumber} berhasil dibuat.`)
      router.push(`/purchases/orders/${created[0].id}`)
      return
    }

    toast.success(`${created.length} PO berhasil dibuat.`)
    router.push('/purchases/orders')
  }

  const itemCount = draftItems.length
  const supplierCount = groupedPreview.length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buat Purchase Order Baru"
        description="Pilih produk, atur jumlah, lalu sistem akan memecah PO sesuai supplier."
        backHref="/purchases/orders"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {itemCount} item
            </Badge>
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {supplierCount} supplier
            </Badge>
            <Button onClick={handleSave} disabled={purchaseLoading || itemCount === 0}>
              Simpan PO
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">Total nilai draft</p>
            <p className="text-2xl font-semibold">{formatCurrency(grandTotal)}</p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">Supplier terlibat</p>
            <p className="text-2xl font-semibold">{supplierCount}</p>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardContent className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">Item PO</p>
            <p className="text-2xl font-semibold">{itemCount}</p>
          </CardContent>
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
              <label className="text-sm font-medium">Nomor draft</label>
              <Input value="Auto generated saat simpan" disabled />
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

          <PurchaseProductSelector
            products={products}
            onAddProducts={addProducts}
            disabled={productsLoading || purchaseLoading}
          />

          <PurchaseItemsTable
            items={draftItems}
            onChangeItem={changeItem}
            onRemoveItem={removeItem}
            disabled={purchaseLoading}
          />
        </div>

        <div className="space-y-6">
          <PurchaseGroupingPreview groups={groupedPreview} />

          <Card className="border-border/70 shadow-sm">
            <CardContent className="space-y-4 p-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Catatan Implementasi</h3>
                <p className="text-sm text-muted-foreground">
                  Draft ini akan menghasilkan satu PO per supplier agar alur penerimaan barang tetap rapi.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
                Pastikan supplier pada produk sudah terhubung, supaya grouping dan penomoran PO berjalan benar.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
