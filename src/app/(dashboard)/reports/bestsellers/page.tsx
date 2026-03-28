import type { Metadata } from 'next'
import { BestsellersReportView } from '@/components/reports/BestsellersReportView'

export const metadata: Metadata = {
  title: 'Produk Terlaris',
}

export default function BestsellersReportPage() {
  return <BestsellersReportView />
}
