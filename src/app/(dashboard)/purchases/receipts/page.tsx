import type { Metadata } from 'next'
import { GRNList } from '@/components/purchases/GRNList'

export const metadata: Metadata = {
  title: 'Penerimaan Barang',
}

export default function PurchaseReceiptsPage() {
  return <GRNList />
}
