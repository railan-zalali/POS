import type { Metadata } from 'next'
import { PurchaseOrderDetail } from '@/components/purchases/PurchaseOrderDetail'

export const metadata: Metadata = {
  title: 'Detail Purchase Order',
}

export default function PurchaseOrderDetailPage() {
  return <PurchaseOrderDetail />
}
