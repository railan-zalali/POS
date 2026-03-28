/**
 * Format angka ke format mata uang Rupiah
 * @example formatCurrency(150000) → "Rp 150.000"
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

/**
 * Format angka ke format ringkas Rupiah (tanpa prefix "Rp ")
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value)
}

/**
 * Parse string Rupiah ke number
 * @example parseCurrency("Rp 150.000") → 150000
 */
export function parseCurrency(value: string): number {
  const cleaned = value.replace(/[^0-9,]/g, '').replace(',', '.')
  return parseFloat(cleaned) || 0
}

/**
 * Format number input dengan separator ribuan
 */
export function formatInputCurrency(value: string | number): string {
  const num = typeof value === 'string' ? parseCurrency(value) : value
  return formatNumber(num)
}
