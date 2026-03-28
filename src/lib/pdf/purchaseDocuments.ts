import type { GRNData } from './GRNTemplate'
import type { POData } from './POTemplate'
import type { GRNWithItems } from '@/hooks/useGRN'
import type { PurchaseOrderWithItems } from '@/hooks/usePurchases'
import { formatDateShort } from '@/lib/utils/date'

type StoreInfo = {
  name: string
  address: string
  phone: string
}

function resolveText(value?: string | null, fallback = '-'): string {
  return value && value.trim().length > 0 ? value : fallback
}

function sumSubtotal(
  items: Array<{ quantityOrdered?: number; quantityReceived?: number; unitPrice: number }>,
  mode: 'po' | 'grn',
): number {
  return items.reduce((sum, item) => {
    const quantity = mode === 'po' ? item.quantityOrdered ?? 0 : item.quantityReceived ?? 0
    return sum + quantity * (item.unitPrice ?? 0)
  }, 0)
}

export function buildPurchaseOrderPdfData(
  purchaseOrder: PurchaseOrderWithItems,
  storeInfo: StoreInfo,
): POData {
  const supplierProfile = purchaseOrder.supplier_profile
  const subtotal =
    purchaseOrder.subtotal ??
    sumSubtotal(
      purchaseOrder.purchase_order_items.map((item) => ({
        quantityOrdered: item.quantity_ordered ?? 0,
        unitPrice: item.unit_price ?? 0,
      })),
      'po',
    )

  return {
    storeInfo: {
      name: resolveText(storeInfo.name, 'Toko Tani Makmur'),
      address: resolveText(storeInfo.address, '-'),
      phone: resolveText(storeInfo.phone, '-'),
    },
    poNumber: purchaseOrder.po_number,
    orderDate: formatDateShort(purchaseOrder.order_date),
    expectedDeliveryDate: purchaseOrder.expected_delivery_date
      ? formatDateShort(purchaseOrder.expected_delivery_date)
      : undefined,
    supplier: {
      name: resolveText(purchaseOrder.supplier_name ?? supplierProfile?.name),
      address: supplierProfile?.address ?? undefined,
      phone: supplierProfile?.phone ?? undefined,
      picName: supplierProfile?.pic_name ?? undefined,
    },
    items: purchaseOrder.purchase_order_items.map((item) => ({
      code: item.product_code ?? undefined,
      name: resolveText(item.product_name, 'Produk'),
      unitName: resolveText(item.unit_name, 'unit'),
      quantityOrdered: item.quantity_ordered ?? 0,
      unitPrice: item.unit_price ?? 0,
      subtotal:
        item.subtotal ?? (item.quantity_ordered ?? 0) * (item.unit_price ?? 0),
      notes: item.notes ?? undefined,
    })),
    subtotal,
    notes: purchaseOrder.notes ?? undefined,
    createdBy: resolveText(
      purchaseOrder.created_by_profile?.full_name ?? purchaseOrder.created_by,
      'Sistem',
    ),
  }
}

export function buildGRNPdfData(
  grn: GRNWithItems,
  storeInfo: StoreInfo,
): GRNData {
  const supplierProfile = grn.supplier_profile
  const totalAmount =
    grn.total_amount ??
    sumSubtotal(
      grn.grn_items.map((item) => ({
        quantityReceived: item.quantity_received,
        unitPrice: item.unit_price,
      })),
      'grn',
    )

  return {
    storeInfo: {
      name: resolveText(storeInfo.name, 'Toko Tani Makmur'),
      address: resolveText(storeInfo.address, '-'),
      phone: resolveText(storeInfo.phone, '-'),
    },
    grnNumber: grn.grn_number,
    receivedDate: formatDateShort(grn.received_date),
    poNumber: grn.po_number ?? undefined,
    supplier: {
      name: resolveText(grn.supplier_name ?? supplierProfile?.name),
    },
    items: grn.grn_items.map((item) => ({
      name: resolveText(item.product_name, 'Produk'),
      unitName: resolveText(item.unit_name, 'unit'),
      quantityOrdered: item.quantity_ordered ?? undefined,
      quantityReceived: item.quantity_received ?? 0,
      batchNumber: item.batch_number ?? undefined,
      expireDate: item.expire_date ? formatDateShort(item.expire_date) : undefined,
      unitPrice: item.unit_price ?? 0,
      subtotal: item.subtotal ?? (item.quantity_received ?? 0) * (item.unit_price ?? 0),
      notes: item.notes ?? undefined,
    })),
    totalAmount,
    notes: grn.notes ?? undefined,
    receivedBy: resolveText(
      grn.received_by_profile?.full_name ?? grn.received_by,
      'Sistem',
    ),
    status: grn.status === 'partial' ? 'partial' : 'complete',
  }
}
