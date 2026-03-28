import type { Metadata } from 'next'

import { StockOpnameDetail } from '@/components/stock-opname/StockOpnameDetail'

export const metadata: Metadata = {
  title: 'Detail Stok Opname',
}

export default function StockOpnameDetailPage() {
  return <StockOpnameDetail />
}
