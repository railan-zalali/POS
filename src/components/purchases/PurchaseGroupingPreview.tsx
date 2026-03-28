'use client'

import { FileText, Truck } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/currency'
import { generatePOPreview } from '@/lib/utils/invoice'
import type { POGroup } from '@/types/app'

interface PurchaseGroupingPreviewProps {
  groups: POGroup[]
}

export function PurchaseGroupingPreview({ groups }: PurchaseGroupingPreviewProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Preview Grouping PO</h3>
          <p className="text-sm text-muted-foreground">
            Sistem akan membuat satu PO per supplier dari item yang dipilih.
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5 rounded-full px-3 py-1">
          <FileText className="h-3.5 w-3.5" />
          {groups.length} grup
        </Badge>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-sm text-muted-foreground">
          Belum ada item yang bisa dikelompokkan.
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {groups.map((group, index) => (
            <Card key={`${group.supplierId}-${index}`} className="border-border/70 shadow-sm">
              <CardHeader className="space-y-2 pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-base">{group.supplierName}</CardTitle>
                  <Badge variant="outline" className="rounded-full px-2 py-0.5">
                    {group.supplierCode || 'SUP'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {generatePOPreview(group.supplierCode || 'PO', 1)} adalah preview nomor PO.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total item</span>
                  <span className="font-medium">{group.items.length}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Nilai PO</span>
                  <span className="font-semibold">{formatCurrency(group.total)}</span>
                </div>
                <div className="space-y-2 rounded-xl bg-muted/30 p-3">
                  {group.items.slice(0, 4).map((item) => (
                    <div key={item.productId} className="flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{item.productName}</p>
                        <p className="text-muted-foreground">
                          {item.quantityOrdered} {item.unitName}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-medium">
                        {formatCurrency(item.subtotal)}
                      </p>
                    </div>
                  ))}
                  {group.items.length > 4 && (
                    <p className="text-xs text-muted-foreground">
                      +{group.items.length - 4} item lainnya
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Truck className="h-3.5 w-3.5" />
                  PO akan dibuat dengan prefix supplier dan nomor urut harian.
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
