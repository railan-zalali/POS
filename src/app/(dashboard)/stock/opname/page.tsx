import type { Metadata } from 'next'

import { StockOpnameList } from '@/components/stock-opname/StockOpnameList'

export const metadata: Metadata = {
  title: 'Stok Opname',
}

export default function StockOpnamePage() {
  return <StockOpnameList />
}
