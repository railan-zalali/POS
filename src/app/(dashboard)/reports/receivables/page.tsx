import type { Metadata } from 'next'
import { ReceivablesReportView } from '@/components/reports/ReceivablesReportView'

export const metadata: Metadata = {
  title: 'Laporan Piutang',
}

export default function ReceivablesReportPage() {
  return <ReceivablesReportView />
}
