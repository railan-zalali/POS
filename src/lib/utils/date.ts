import { format, formatDistanceToNow, isValid, parseISO, differenceInDays } from 'date-fns'
import { id } from 'date-fns/locale'

/**
 * Format tanggal ke format Indonesia: 27 Maret 2025
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '-'
  return format(d, 'd MMMM yyyy', { locale: id })
}

/**
 * Format tanggal + waktu: 27 Maret 2025, 14:30
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '-'
  return format(d, 'd MMMM yyyy, HH:mm', { locale: id })
}

/**
 * Format tanggal singkat: 27/03/2025
 */
export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '-'
  return format(d, 'dd/MM/yyyy')
}

/**
 * Format waktu relatif: "3 hari yang lalu"
 */
export function formatRelativeTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '-'
  return formatDistanceToNow(d, { addSuffix: true, locale: id })
}

/**
 * Cek apakah produk akan expired dalam X hari ke depan
 */
export function isExpiringSoon(expireDate: string | Date | null | undefined, daysThreshold = 30): boolean {
  if (!expireDate) return false
  const d = typeof expireDate === 'string' ? parseISO(expireDate) : expireDate
  if (!isValid(d)) return false
  const daysLeft = differenceInDays(d, new Date())
  return daysLeft >= 0 && daysLeft <= daysThreshold
}

/**
 * Hitung sisa hari sampai expired
 * @returns null jika tidak ada tanggal, negatif jika sudah expired
 */
export function getDaysUntilExpiry(expireDate: string | Date | null | undefined): number | null {
  if (!expireDate) return null
  const d = typeof expireDate === 'string' ? parseISO(expireDate) : expireDate
  if (!isValid(d)) return null
  return differenceInDays(d, new Date())
}

/**
 * Format untuk input date (YYYY-MM-DD)
 */
export function toInputDate(date: Date | null): string {
  if (!date || !isValid(date)) return ''
  return format(date, 'yyyy-MM-dd')
}

/**
 * Dapatkan tanggal awal dan akhir bulan ini
 */
export function getCurrentMonthRange(): { from: Date; to: Date } {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return { from, to }
}

/**
 * Dapatkan tanggal awal dan akhir minggu ini.
 */
export function getCurrentWeekRange(): { from: Date; to: Date } {
  const now = new Date()
  const day = now.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  const from = new Date(now)
  from.setDate(now.getDate() + diffToMonday)
  from.setHours(0, 0, 0, 0)

  const to = new Date(from)
  to.setDate(from.getDate() + 6)
  to.setHours(23, 59, 59, 999)

  return { from, to }
}

/**
 * Dapatkan tanggal awal hari ini
 */
export function getToday(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}
