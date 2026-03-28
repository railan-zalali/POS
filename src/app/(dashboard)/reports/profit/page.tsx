import type { Metadata } from 'next'
import { ProfitReportView } from '@/components/reports/ProfitReportView'

export const metadata: Metadata = {
  title: 'Laporan Laba Rugi',
}

export default function ProfitReportPage() {
  return <ProfitReportView />
}
