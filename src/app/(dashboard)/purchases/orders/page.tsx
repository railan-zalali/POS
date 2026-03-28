import type { Metadata } from 'next'
import { PurchaseOrderList } from '@/components/purchases/PurchaseOrderList'

export const metadata: Metadata = {
  title: 'Purchase Order',
}

export default function PurchaseOrdersPage() {
  return <PurchaseOrderList />
}
