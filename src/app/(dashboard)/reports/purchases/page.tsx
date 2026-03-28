import type { Metadata } from 'next'
import { PurchasesReportView } from '@/components/reports/PurchasesReportView'

export const metadata: Metadata = {
  title: 'Laporan Pembelian',
}

export default function PurchasesReportPage() {
  return <PurchasesReportView />
}
