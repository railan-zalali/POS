'use client'

import { useMemo, useState } from 'react'
import { Check, Package, Search, SortAsc } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import type { ProductWithRelations } from '@/hooks/useProducts'
import { formatCurrency } from '@/lib/utils/currency'

interface PurchaseProductSelectorProps {
  products: ProductWithRelations[]
  onAddProducts: (products: ProductWithRelations[]) => void
  disabled?: boolean
  allowedSupplierId?: string
}

function getPrimarySupplier(product: ProductWithRelations): string {
  const primary = product.product_suppliers.find((supplier) => supplier.is_primary)
  return (
    primary?.suppliers?.name ??
    product.product_suppliers[0]?.suppliers?.name ??
    'Tanpa supplier'
  )
}

function matchesAllowedSupplier(
  product: ProductWithRelations,
  allowedSupplierId?: string,
): boolean {
  if (!allowedSupplierId) return true

  return product.product_suppliers.some(
    (supplier) => supplier.supplier_id === allowedSupplierId,
  )
}

function getPurchaseUnit(product: ProductWithRelations): string {
  const unit =
    product.product_units.find((u) => u.is_purchase_unit) ??
    product.product_units.find((u) => u.is_base_unit) ??
    product.product_units[0]

  return unit?.units?.name ?? 'unit'
}

function getPurchasePrice(product: ProductWithRelations): number {
  const unit =
    product.product_units.find((u) => u.is_purchase_unit) ??
    product.product_units.find((u) => u.is_base_unit) ??
    product.product_units[0]

  return (
    unit?.purchase_price ??
    product.product_suppliers.find((supplier) => supplier.is_primary)?.purchase_price ??
    product.purchase_price ??
    0
  )
}

function getStockLabel(product: ProductWithRelations): string {
  const baseUnit = product.product_units.find((u) => u.is_base_unit)
  return `${product.current_stock ?? 0} ${baseUnit?.units?.name ?? 'unit'}`
}

export function PurchaseProductSelector({
  products,
  onAddProducts,
  disabled = false,
  allowedSupplierId,
}: PurchaseProductSelectorProps) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [showLowStockFirst, setShowLowStockFirst] = useState(true)

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()

    const sorted = [...products].sort((a, b) => {
      if (!showLowStockFirst) {
        return a.name.localeCompare(b.name, 'id')
      }

      const aLow =
        a.min_stock != null && a.current_stock != null && a.current_stock <= a.min_stock
      const bLow =
        b.min_stock != null && b.current_stock != null && b.current_stock <= b.min_stock

      if (aLow !== bLow) return Number(bLow) - Number(aLow)
      return a.name.localeCompare(b.name, 'id')
    })

    const scoped = sorted.filter((product) =>
      matchesAllowedSupplier(product, allowedSupplierId),
    )

    if (!term) return scoped

    return scoped.filter((product) => {
      const text = [
        product.name,
        product.code,
        product.barcode ?? '',
        getPrimarySupplier(product),
        product.categories?.name ?? '',
      ]
        .join(' ')
        .toLowerCase()

      return text.includes(term)
    })
  }, [allowedSupplierId, products, search, showLowStockFirst])

  const visibleSelected = filteredProducts.filter((product) =>
    selectedIds.includes(product.id),
  )

  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((product) => selectedIds.includes(product.id))

  const toggleProduct = (productId: string) => {
    setSelectedIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    )
  }

  const handleSelectVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !filteredProducts.some((product) => product.id === id)),
      )
      return
    }

    setSelectedIds((current) => {
      const next = new Set(current)
      filteredProducts.forEach((product) => next.add(product.id))
      return Array.from(next)
    })
  }

  const handleAdd = () => {
    const selectedProducts = products.filter((product) =>
      selectedIds.includes(product.id),
    )
    onAddProducts(selectedProducts)
    setSelectedIds([])
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <h3 className="text-base font-semibold">Pilih Produk</h3>
          <p className="text-sm text-muted-foreground">
            Cari produk, lalu pilih beberapa item sekaligus untuk dimasukkan ke draft PO.
          </p>
          {allowedSupplierId && (
            <p className="text-xs text-muted-foreground">
              Hanya produk dari supplier PO ini yang dapat ditambahkan.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowLowStockFirst((current) => !current)}
            disabled={disabled}
          >
            <SortAsc className="mr-2 h-4 w-4" />
            {showLowStockFirst ? 'Stok rendah dulu' : 'Urut A-Z'}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleAdd}
            disabled={disabled || selectedIds.length === 0}
          >
            <Check className="mr-2 h-4 w-4" />
            Tambah {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
          </Button>
        </div>
      </div>

      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari nama produk, kode, barcode, supplier..."
          className="pl-9"
          disabled={disabled}
        />
      </div>

      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          onClick={handleSelectVisible}
          disabled={disabled || filteredProducts.length === 0}
        >
          <Checkbox
            checked={allVisibleSelected}
            aria-hidden="true"
            className="mr-2"
          />
          {allVisibleSelected ? 'Batal pilih hasil' : 'Pilih hasil tampil'}
        </Button>
        <span>{filteredProducts.length} produk tampil</span>
        {visibleSelected.length > 0 && (
          <>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{visibleSelected.length} dipilih</span>
          </>
        )}
      </div>

      <ScrollArea className="h-[520px] rounded-xl border border-border">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[48px_minmax(0,1.6fr)_minmax(220px,0.8fr)_140px_140px_140px] border-b border-border bg-muted/40 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <div />
            <div>Produk</div>
            <div>Supplier</div>
            <div className="text-right">Stok</div>
            <div className="text-right">Harga Beli</div>
            <div>Satuan</div>
          </div>

          <div className="divide-y divide-border">
            {filteredProducts.length === 0 ? (
              <div className="flex min-h-[280px] items-center justify-center px-6 text-center">
                <div className="space-y-2">
                  <Package className="mx-auto h-10 w-10 text-muted-foreground" />
                  <p className="font-medium">Produk tidak ditemukan</p>
                  <p className="text-sm text-muted-foreground">
                    Coba ubah kata kunci pencarian atau reset filter dari halaman produk.
                  </p>
                </div>
              </div>
            ) : (
              filteredProducts.map((product) => {
                const selected = selectedIds.includes(product.id)
                const isLowStock =
                  product.min_stock != null &&
                  product.current_stock != null &&
                  product.current_stock <= product.min_stock

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => toggleProduct(product.id)}
                    disabled={disabled}
                    className={cn(
                      'grid w-full grid-cols-[48px_minmax(0,1.6fr)_minmax(220px,0.8fr)_140px_140px_140px] items-center px-4 py-3 text-left transition-colors',
                      selected ? 'bg-primary/5' : 'hover:bg-muted/40',
                      disabled && 'cursor-not-allowed opacity-70',
                    )}
                  >
                    <div className="pr-2">
                      <Checkbox checked={selected} aria-hidden="true" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                          {product.image_urls?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.image_urls[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{product.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {product.code}
                          </p>
                          {isLowStock && (
                            <p className="text-xs font-medium text-amber-600">
                              Stok rendah
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 text-sm">
                      <p className="truncate font-medium">{getPrimarySupplier(product)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {product.categories?.name ?? 'Tanpa kategori'}
                      </p>
                    </div>

                    <div className="text-right text-sm">
                      <p className={cn('font-semibold', isLowStock && 'text-amber-600')}>
                        {getStockLabel(product)}
                      </p>
                    </div>

                    <div className="text-right text-sm font-medium">
                      {formatCurrency(getPurchasePrice(product))}
                    </div>

                    <div className="text-sm text-muted-foreground">
                      {getPurchaseUnit(product)}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
