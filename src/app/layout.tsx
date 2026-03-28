import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: {
    default: 'Toko Tani Makmur - POS System',
    template: '%s | Toko Tani Makmur',
  },
  description:
    'Sistem Point of Sale untuk Toko Tani Makmur — kelola penjualan, stok, pembelian, dan laporan keuangan dengan mudah.',
  keywords: ['POS', 'toko tani', 'pertanian', 'kasir', 'inventory'],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <TooltipProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              classNames: {
                toast: 'font-sans',
              },
            }}
            richColors
          />
        </TooltipProvider>
      </body>
    </html>
  )
}
