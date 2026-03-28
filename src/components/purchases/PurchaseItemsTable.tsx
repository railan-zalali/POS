'use client'

import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CurrencyInput } from '@/components/shared'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/utils/currency'
import type { PurchaseDraftItem } from '@/types/app'

interface PurchaseItemsTableProps {
  items: PurchaseDraftItem[]
  onChangeItem: (id: string, next: Partial<PurchaseDraftItem>) => void
  onRemoveItem: (id: string) => void
  disabled?: boolean
}

export function PurchaseItemsTable({
  items,
  onChangeItem,
  onRemoveItem,
  disabled = false,
}: PurchaseItemsTableProps) {
  const total = items.reduce((sum, item) => sum + item.subtotal, 0)

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Draft Item</h3>
          <p className="text-sm text-muted-foreground">
            Atur kuantitas, harga beli, dan catatan untuk setiap baris.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Total sementara</p>
          <p className="text-lg font-semibold">{formatCurrency(total)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_140px_180px_140px_180px_52px] border-b border-border bg-muted/40 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <div>Produk</div>
          <div>Supplier</div>
          <div className="text-right">Qty</div>
          <div className="text-right">Harga Beli</div>
          <div className="text-right">Subtotal</div>
          <div>Catatan</div>
          <div />
        </div>

        <div className="divide-y divide-border">
          {items.length === 0 ? (
            <div className="flex min-h-[220px] items-center justify-center px-6 text-center text-sm text-muted-foreground">
              Belum ada item. Gunakan panel produk untuk menambahkan produk ke draft PO.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className={cn(
                  'grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_140px_180px_140px_180px_52px] items-start gap-3 px-4 py-4',
                  disabled && 'opacity-70',
                )}
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.productName}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {item.productCode}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Satuan: {item.unitName}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.supplierName}</p>
                  <p className="text-xs text-muted-foreground">{item.supplierId}</p>
                </div>

                <div>
                  <Input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={item.quantityOrdered}
                    onChange={(event) =>
                      onChangeItem(item.productId, {
                        quantityOrdered: Number(event.target.value || 0),
                      })
                    }
                    disabled={disabled}
                    className="text-right tabular-nums"
                  />
                </div>

                <div>
                  <CurrencyInput
                    value={item.unitPrice}
                    onChange={(value) =>
                      onChangeItem(item.productId, {
                        unitPrice: value,
                      })
                    }
                    disabled={disabled}
                    className="text-right"
                  />
                </div>

                <div className="pt-2 text-right font-semibold tabular-nums">
                  {formatCurrency(item.subtotal)}
                </div>

                <div>
                  <Textarea
                    value={item.notes ?? ''}
                    onChange={(event) =>
                      onChangeItem(item.productId, { notes: event.target.value })
                    }
                    disabled={disabled}
                    rows={2}
                    placeholder="Catatan"
                    className="min-h-[42px] resize-none"
                  />
                </div>

                <div className="pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemoveItem(item.productId)}
                    disabled={disabled}
                    aria-label={`Hapus ${item.productName}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
