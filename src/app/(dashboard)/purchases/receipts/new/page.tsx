import type { Metadata } from 'next'
import { Suspense } from 'react'
import { GRNWorkspace } from '@/components/purchases/GRNWorkspace'

export const metadata: Metadata = {
  title: 'Buat GRN Baru',
}

export default function NewReceiptPage() {
  return (
    <Suspense fallback={null}>
      <GRNWorkspace />
    </Suspense>
  )
}
