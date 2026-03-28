'use client'

import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CurrencyInput } from '@/components/shared'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/utils/currency'
import type { GRNDraftItem } from '@/types/app'

interface GRNItemsTableProps {
  items: GRNDraftItem[]
  onChangeItem: (id: string, next: Partial<GRNDraftItem>) => void
  onRemoveItem: (id: string) => void
  disabled?: boolean
}

export function GRNItemsTable({
  items,
  onChangeItem,
  onRemoveItem,
  disabled = false,
}: GRNItemsTableProps) {
  const total = items.reduce((sum, item) => sum + item.subtotal, 0)

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Item Penerimaan</h3>
          <p className="text-sm text-muted-foreground">
            Sesuaikan qty diterima, batch, expiry, dan catatan per baris.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Total GRN</p>
          <p className="text-lg font-semibold">{formatCurrency(total)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-[minmax(0,1.4fr)_120px_140px_140px_180px_140px_180px_52px] border-b border-border bg-muted/40 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <div>Produk</div>
          <div className="text-right">Qty PO</div>
          <div className="text-right">Qty Terima</div>
          <div className="text-right">Harga</div>
          <div>No. Batch</div>
          <div>Expired</div>
          <div>Catatan</div>
          <div />
        </div>

        <div className="divide-y divide-border">
          {items.length === 0 ? (
            <div className="flex min-h-[220px] items-center justify-center px-6 text-center text-sm text-muted-foreground">
              Pilih PO terlebih dahulu untuk memuat item penerimaan.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className={cn(
                  'grid grid-cols-[minmax(0,1.4fr)_120px_140px_140px_180px_140px_180px_52px] items-start gap-3 px-4 py-4',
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

                <div className="pt-2 text-right font-medium tabular-nums">
                  {item.quantityOrdered}
                </div>

                <div>
                  <Input
                    type="number"
                    min="0"
                    step="0.001"
                    value={item.quantityReceived}
                    onChange={(event) =>
                      onChangeItem(item.productId, {
                        quantityReceived: Number(event.target.value || 0),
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
                      onChangeItem(item.productId, { unitPrice: value })
                    }
                    disabled={disabled}
                    className="text-right"
                  />
                </div>

                <div>
                  <Input
                    value={item.batchNumber ?? ''}
                    onChange={(event) =>
                      onChangeItem(item.productId, { batchNumber: event.target.value })
                    }
                    disabled={disabled}
                    placeholder="Auto"
                  />
                </div>

                <div>
                  <Input
                    type="date"
                    value={item.expireDate ?? ''}
                    onChange={(event) =>
                      onChangeItem(item.productId, { expireDate: event.target.value })
                    }
                    disabled={disabled}
                  />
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
