"use client";

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[app/error]', error)
  }, [error])

  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center bg-muted/20 p-6">
      <Card className="w-full max-w-xl border-border/70 shadow-sm">
        <CardContent className="space-y-6 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 text-rose-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Terjadi kesalahan</h1>
            <p className="text-sm text-muted-foreground">
              Sistem sempat gagal memuat halaman ini. Coba muat ulang atau kembali ke dashboard.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Coba Lagi
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard">
                <Home className="mr-2 h-4 w-4" />
                Ke Dashboard
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
