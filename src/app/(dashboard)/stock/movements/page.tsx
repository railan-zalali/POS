import type { Metadata } from 'next'
import { StockMovementsView } from '@/components/reports/StockMovementsView'

export const metadata: Metadata = {
  title: 'Pergerakan Stok',
}

export default function StockMovementsPage() {
  return <StockMovementsView />
}
