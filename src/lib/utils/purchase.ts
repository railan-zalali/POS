import { format } from 'date-fns'
import type { POGroup, POItem } from '@/types/app'

export interface SupplierLookupItem {
  id: string
  name: string
  code?: string | null
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 3,
  }).format(value)
}

export function groupPurchaseItemsBySupplier(
  items: POItem[],
  supplierLookup: Map<string, SupplierLookupItem>,
): POGroup[] {
  const groups = new Map<string, POGroup>()

  for (const item of items) {
    const supplier = supplierLookup.get(item.supplierId)
    const supplierName = supplier?.name ?? item.supplierName ?? 'Supplier'
    const supplierCode = normalizeDocumentSegment(
      supplier?.code ?? supplierName,
    )
    const existing = groups.get(item.supplierId)

    if (!existing) {
      groups.set(item.supplierId, {
        supplierId: item.supplierId,
        supplierName,
        supplierCode,
        items: [item],
        total: item.subtotal,
      })
      continue
    }

    existing.items.push(item)
    existing.total += item.subtotal
  }

  return Array.from(groups.values()).sort((a, b) =>
    a.supplierName.localeCompare(b.supplierName, 'id'),
  )
}

export function calcItemSubtotal(
  quantity: number,
  unitPrice: number,
  discountAmount = 0,
): number {
  return Math.max(0, quantity * unitPrice - discountAmount)
}

export function formatDateInput(value: Date): string {
  return format(value, 'yyyy-MM-dd')
}

export function getDefaultPurchaseDate(): string {
  return formatDateInput(new Date())
}

function normalizeDocumentSegment(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
