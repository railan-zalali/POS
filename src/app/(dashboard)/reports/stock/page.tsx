import type { Metadata } from 'next'
import { StockReportView } from '@/components/reports/StockReportView'

export const metadata: Metadata = {
  title: 'Laporan Stok',
}

export default function StockReportPage() {
  return <StockReportView />
}
