import type { Metadata } from 'next'
import { SalesReportView } from '@/components/reports/SalesReportView'

export const metadata: Metadata = {
  title: 'Laporan Penjualan',
}

export default function SalesReportPage() {
  return <SalesReportView />
}
