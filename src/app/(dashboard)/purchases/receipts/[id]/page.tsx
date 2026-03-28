import type { Metadata } from 'next'
import { GRNDetail } from '@/components/purchases/GRNDetail'

export const metadata: Metadata = {
  title: 'Detail GRN',
}

export default function ReceiptDetailPage() {
  return <GRNDetail />
}
