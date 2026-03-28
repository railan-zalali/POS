import type { Metadata } from 'next'
import { BarChart3, BellRing, CreditCard, Package2 } from 'lucide-react'
import LoginForm from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Masuk ke sistem POS Toko Tani Makmur',
}

const features = [
  { icon: Package2, text: 'Manajemen stok FIFO/FEFO otomatis' },
  { icon: CreditCard, text: 'Kasir cepat dengan berbagai metode bayar' },
  { icon: BarChart3, text: 'Laporan penjualan dan laba rugi real-time' },
  { icon: BellRing, text: 'Alert kadaluarsa dan stok minimum' },
]

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 overflow-hidden bg-brand-gradient lg:flex lg:flex-col">
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute right-[-2.5rem] top-1/3 h-48 w-48 rounded-full bg-white/10 blur-xl" />
        <div className="absolute bottom-[-2.5rem] left-1/4 h-80 w-80 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 flex h-full flex-col p-12">
          <div className="mb-auto flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C9 2 6.5 4.5 6.5 7.5C6.5 9.5 7.5 11.3 9 12.3V14H7V16H9V22H15V16H17V14H15V12.3C16.5 11.3 17.5 9.5 17.5 7.5C17.5 4.5 15 2 12 2Z" fill="white" />
                <path d="M4 10C4 8 5.5 6.5 7.5 6.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M20 10C20 8 18.5 6.5 16.5 6.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold leading-tight text-white">Toko Tani Makmur</p>
              <p className="text-xs text-white/60">Point of Sale System</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center">
            <h1 className="mb-4 text-4xl font-bold leading-tight text-white">
              Kelola Toko Tani
              <br />
              <span className="text-white/80">dengan Lebih Mudah</span>
            </h1>
            <p className="mb-8 max-w-sm text-lg leading-relaxed text-white/70">
              Sistem POS lengkap untuk manajemen stok, penjualan, pembelian, dan laporan bisnis pertanian Anda.
            </p>

            <div className="space-y-3">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3 text-white/80">
                  <feature.icon className="h-5 w-5 shrink-0" />
                  <span className="text-sm">{feature.text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-white/40">
            Copyright 2026 Toko Tani Makmur. All rights reserved.
          </p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-background p-8">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C9 2 6.5 4.5 6.5 7.5C6.5 9.5 7.5 11.3 9 12.3V14H7V16H9V22H15V16H17V14H15V12.3C16.5 11.3 17.5 9.5 17.5 7.5C17.5 4.5 15 2 12 2Z" fill="white" />
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold leading-tight">Toko Tani Makmur</p>
              <p className="text-xs text-muted-foreground">Point of Sale System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="mb-1 text-2xl font-bold text-foreground">Selamat Datang</h2>
            <p className="text-sm text-muted-foreground">
              Masuk untuk mengakses sistem POS
            </p>
          </div>

          <LoginForm />
        </div>
      </div>
    </div>
  )
}
