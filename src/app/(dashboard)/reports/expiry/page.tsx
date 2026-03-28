import type { Metadata } from 'next'
import { ExpiryReportView } from '@/components/reports/ExpiryReportView'

export const metadata: Metadata = {
  title: 'Laporan Kadaluarsa',
}

export default function ExpiryReportPage() {
  return <ExpiryReportView />
}
