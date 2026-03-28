import type { Metadata } from 'next'

import { PosWorkspace } from '@/components/pos/PosWorkspace'

export const metadata: Metadata = {
  title: 'Point of Sale',
}

export default function POSPage() {
  return <PosWorkspace />
}
