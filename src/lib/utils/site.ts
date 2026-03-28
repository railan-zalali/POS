const FALLBACK_SITE_URL = 'http://localhost:3000'

export const SITE_NAME = 'Toko Tani Makmur POS'
export const SITE_DESCRIPTION =
  'Sistem Point of Sale internal untuk mengelola penjualan, stok, pembelian, dan laporan Toko Tani Makmur.'

function normalizeUrl(value: string) {
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value
  }

  return `https://${value}`
}

export function getSiteUrl() {
  const value =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL

  if (!value) {
    return FALLBACK_SITE_URL
  }

  return normalizeUrl(value)
}
