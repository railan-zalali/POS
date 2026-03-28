"use client";

import Link from 'next/link'
import { AlertTriangle, Home } from 'lucide-react'

import { Button } from '@/components/ui/button'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="id">
      <body className="bg-background text-foreground">
        <main className="flex min-h-screen items-center justify-center p-6">
          <div className="max-w-lg space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10 text-rose-600">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">Aplikasi mengalami masalah</h1>
              <p className="text-sm text-muted-foreground">
                Kami sudah menangkap kesalahan ini. Silakan coba muat ulang atau kembali ke dashboard.
              </p>
              <p className="text-xs text-muted-foreground">{error.message}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={reset}>Muat Ulang</Button>
              <Button asChild variant="outline">
                <Link href="/dashboard">
                  <Home className="mr-2 h-4 w-4" />
                  Ke Dashboard
                </Link>
              </Button>
            </div>
          </div>
        </main>
      </body>
    </html>
  )
}
