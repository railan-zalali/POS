import type { Metadata } from 'next'
import { PurchaseOrderEditWorkspace } from '@/components/purchases/PurchaseOrderEditWorkspace'

export const metadata: Metadata = {
  title: 'Edit Purchase Order',
}

export default function EditPurchaseOrderPage() {
  return <PurchaseOrderEditWorkspace />
}
