import Link from 'next/link'
import { AlertTriangle, Home, ShoppingCart } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen items-center justify-center bg-muted/20 p-6">
      <Card className="w-full max-w-xl border-border/70 shadow-sm">
        <CardContent className="space-y-6 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Halaman tidak ditemukan</h1>
            <p className="text-sm text-muted-foreground">
              URL yang kamu buka tidak ada atau sudah dipindahkan. Coba kembali ke dashboard atau langsung ke POS.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/dashboard">
                <Home className="mr-2 h-4 w-4" />
                Ke Dashboard
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/pos">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Buka POS
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
