import type { Metadata } from 'next'
import { PurchaseOrderWorkspace } from '@/components/purchases/PurchaseOrderWorkspace'

export const metadata: Metadata = {
  title: 'Buat Purchase Order Baru',
}

export default function NewPurchaseOrderPage() {
  return <PurchaseOrderWorkspace />
}
