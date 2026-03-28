import type { Metadata } from 'next'

import { StockOpnameWorkspace } from '@/components/stock-opname/StockOpnameWorkspace'

export const metadata: Metadata = {
  title: 'Buat Sesi Opname',
}

export default function NewStockOpnamePage() {
  return <StockOpnameWorkspace />
}
