import type { Metadata } from 'next'
import LoginForm from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Masuk ke sistem POS Toko Tani Makmur',
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex">
      {/* Left: Illustration Panel */}
      <div className="hidden lg:flex flex-col w-1/2 bg-brand-gradient relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute top-1/3 -right-10 w-48 h-48 rounded-full bg-white/10 blur-xl" />
        <div className="absolute -bottom-10 left-1/4 w-80 h-80 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-auto">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C9 2 6.5 4.5 6.5 7.5C6.5 9.5 7.5 11.3 9 12.3V14H7V16H9V22H15V16H17V14H15V12.3C16.5 11.3 17.5 9.5 17.5 7.5C17.5 4.5 15 2 12 2Z" fill="white"/>
                <path d="M4 10C4 8 5.5 6.5 7.5 6.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M20 10C20 8 18.5 6.5 16.5 6.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <p className="text-white font-bold text-lg leading-tight">Toko Tani Makmur</p>
              <p className="text-white/60 text-xs">Point of Sale System</p>
            </div>
          </div>

          {/* Hero content */}
          <div className="flex-1 flex flex-col justify-center">
            <h1 className="text-white text-4xl font-bold leading-tight mb-4">
              Kelola Toko Tani<br />
              <span className="text-white/80">dengan Lebih Mudah</span>
            </h1>
            <p className="text-white/70 text-lg leading-relaxed mb-8 max-w-sm">
              Sistem POS lengkap untuk manajemen stok, penjualan, pembelian, 
              dan laporan bisnis pertanian Anda.
            </p>

            {/* Feature list */}
            <div className="space-y-3">
              {[
                { icon: '📦', text: 'Manajemen stok FIFO/FEFO otomatis' },
                { icon: '💰', text: 'Kasir cepat dengan berbagai metode bayar' },
                { icon: '📊', text: 'Laporan penjualan & laba rugi real-time' },
                { icon: '🔔', text: 'Alert kadaluarsa & stok minimum' },
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3 text-white/80">
                  <span className="text-lg">{feature.icon}</span>
                  <span className="text-sm">{feature.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <p className="text-white/40 text-xs">
            © 2025 Toko Tani Makmur. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C9 2 6.5 4.5 6.5 7.5C6.5 9.5 7.5 11.3 9 12.3V14H7V16H9V22H15V16H17V14H15V12.3C16.5 11.3 17.5 9.5 17.5 7.5C17.5 4.5 15 2 12 2Z" fill="white"/>
              </svg>
            </div>
            <div>
              <p className="font-bold text-lg leading-tight">Toko Tani Makmur</p>
              <p className="text-muted-foreground text-xs">Point of Sale System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-1">Selamat Datang</h2>
            <p className="text-muted-foreground text-sm">
              Masuk untuk mengakses sistem POS
            </p>
          </div>

          <LoginForm />
        </div>
      </div>
    </div>
  )
}
