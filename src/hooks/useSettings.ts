'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

// ─── Types ────────────────────────────────────────────────────────────────────

export type StockMethod = 'FIFO' | 'FEFO'

export interface UseSettingsReturn {
  // Raw key-value map (all values coerced to string)
  settings: Record<string, string>
  isLoading: boolean
  error: string | null

  // Core operations
  fetchSettings: () => Promise<void>
  getSetting: (key: string, defaultValue?: string) => string
  updateSetting: (key: string, value: string) => Promise<boolean>
  updateSettings: (updates: Record<string, string>) => Promise<boolean>

  // ── Convenience getters ──────────────────────────────────────────────────
  // Store info
  storeName: string
  storeAddress: string
  storePhone: string
  storeEmail: string
  storeLogo: string
  storeTaxNumber: string

  // Tax
  taxEnabled: boolean
  taxRate: number
  taxLabel: string

  // Stock
  defaultStockMethod: StockMethod

  // Invoice / document prefixes
  invoicePrefix: string
  poPrefix: string
  grnPrefix: string

  // Alert thresholds
  lowStockAlertDays: number
  expiryAlertDays: number

  // Receipt
  receiptFooterText: string
  receiptPrintAuto: boolean
  receiptShowCashier: boolean
  receiptShowLogo: boolean

  // Sequence
  invoiceSequenceLength: number
}

// ─── Default values ───────────────────────────────────────────────────────────

const DEFAULTS: Record<string, string> = {
  store_name: 'Toko Tani Makmur',
  store_address: '',
  store_phone: '',
  store_email: '',
  store_logo_url: '',
  store_tax_number: '',

  tax_enabled: 'false',
  tax_rate: '11',
  tax_label: 'PPN',

  default_stock_method: 'FIFO',

  invoice_prefix: 'INV',
  po_prefix: 'PO',
  grn_prefix: 'GRN',
  invoice_sequence_length: '6',

  low_stock_alert_days: '0',
  expiry_alert_days: '30',

  receipt_footer_text: 'Terima kasih atas pembelian Anda!',
  receipt_print_auto: 'false',
  receipt_show_cashier: 'true',
  receipt_show_logo: 'true',
}

// ─── Helper: coerce any Json value to a plain string ─────────────────────────

function jsonToString(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  // Objects / arrays → JSON string
  try {
    return JSON.stringify(value)
  } catch {
    return ''
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<Record<string, string>>({
    ...DEFAULTS,
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch all settings ─────────────────────────────────────────────────────

  const fetchSettings = useCallback(async (): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('settings')
        .select('key, value')

      if (fetchError) {
        console.error('[useSettings] fetchSettings:', fetchError.message)
        setError(fetchError.message)
        return
      }

      if (!data || data.length === 0) return

      const mapped: Record<string, string> = { ...DEFAULTS }

      for (const row of data) {
        mapped[row.key] = jsonToString(row.value)
      }

      setSettings(mapped)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat pengaturan aplikasi'
      console.error('[useSettings] fetchSettings unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── Get single setting ─────────────────────────────────────────────────────

  const getSetting = useCallback(
    (key: string, defaultValue?: string): string => {
      const val = settings[key]
      if (val !== undefined && val !== '') return val
      if (defaultValue !== undefined) return defaultValue
      return DEFAULTS[key] ?? ''
    },
    [settings]
  )

  // ── Update single setting ──────────────────────────────────────────────────

  const updateSetting = useCallback(
    async (key: string, value: string): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Upsert: insert if not exists, update if exists
        const { error: upsertError } = await supabase
          .from('settings')
          .upsert(
            {
              key,
              value: value as unknown as never, // Json column accepts string
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'key' }
          )

        if (upsertError) {
          console.error('[useSettings] updateSetting:', upsertError.message)
          setError(upsertError.message)
          return false
        }

        // Optimistic local update
        setSettings((prev) => ({ ...prev, [key]: value }))
        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal menyimpan pengaturan'
        console.error('[useSettings] updateSetting unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Update multiple settings at once ──────────────────────────────────────

  const updateSettings = useCallback(
    async (updates: Record<string, string>): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        const rows = Object.entries(updates).map(([key, value]) => ({
          key,
          value: value as unknown as never,
          updated_at: new Date().toISOString(),
        }))

        const { error: upsertError } = await supabase
          .from('settings')
          .upsert(rows, { onConflict: 'key' })

        if (upsertError) {
          console.error('[useSettings] updateSettings:', upsertError.message)
          setError(upsertError.message)
          return false
        }

        // Optimistic local update
        setSettings((prev) => ({ ...prev, ...updates }))
        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal menyimpan pengaturan'
        console.error('[useSettings] updateSettings unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  // ── Convenience getters ────────────────────────────────────────────────────

  const storeName = settings['store_name'] ?? DEFAULTS['store_name']
  const storeAddress = settings['store_address'] ?? ''
  const storePhone = settings['store_phone'] ?? ''
  const storeEmail = settings['store_email'] ?? ''
  const storeLogo = settings['store_logo_url'] ?? ''
  const storeTaxNumber = settings['store_tax_number'] ?? ''

  const taxEnabled =
    (settings['tax_enabled'] ?? DEFAULTS['tax_enabled']).toLowerCase() === 'true'
  const taxRate = parseFloat(settings['tax_rate'] ?? DEFAULTS['tax_rate']) || 11
  const taxLabel = settings['tax_label'] ?? DEFAULTS['tax_label']

  const rawStockMethod = (
    settings['default_stock_method'] ?? DEFAULTS['default_stock_method']
  ).toUpperCase()
  const defaultStockMethod: StockMethod =
    rawStockMethod === 'FEFO' ? 'FEFO' : 'FIFO'

  const invoicePrefix = settings['invoice_prefix'] ?? DEFAULTS['invoice_prefix']
  const poPrefix = settings['po_prefix'] ?? DEFAULTS['po_prefix']
  const grnPrefix = settings['grn_prefix'] ?? DEFAULTS['grn_prefix']
  const invoiceSequenceLength =
    parseInt(
      settings['invoice_sequence_length'] ?? DEFAULTS['invoice_sequence_length'],
      10
    ) || 6

  const lowStockAlertDays =
    parseInt(
      settings['low_stock_alert_days'] ?? DEFAULTS['low_stock_alert_days'],
      10
    ) || 0
  const expiryAlertDays =
    parseInt(
      settings['expiry_alert_days'] ?? DEFAULTS['expiry_alert_days'],
      10
    ) || 30

  const receiptFooterText =
    settings['receipt_footer_text'] ?? DEFAULTS['receipt_footer_text']
  const receiptPrintAuto =
    (settings['receipt_print_auto'] ?? DEFAULTS['receipt_print_auto']).toLowerCase() ===
    'true'
  const receiptShowCashier =
    (settings['receipt_show_cashier'] ?? DEFAULTS['receipt_show_cashier']).toLowerCase() !==
    'false'
  const receiptShowLogo =
    (settings['receipt_show_logo'] ?? DEFAULTS['receipt_show_logo']).toLowerCase() !==
    'false'

  // ── Return ─────────────────────────────────────────────────────────────────

  return {
    settings,
    isLoading,
    error,

    fetchSettings,
    getSetting,
    updateSetting,
    updateSettings,

    // Store
    storeName,
    storeAddress,
    storePhone,
    storeEmail,
    storeLogo,
    storeTaxNumber,

    // Tax
    taxEnabled,
    taxRate,
    taxLabel,

    // Stock
    defaultStockMethod,

    // Prefixes
    invoicePrefix,
    poPrefix,
    grnPrefix,
    invoiceSequenceLength,

    // Alerts
    lowStockAlertDays,
    expiryAlertDays,

    // Receipt
    receiptFooterText,
    receiptPrintAuto,
    receiptShowCashier,
    receiptShowLogo,
  }
}
