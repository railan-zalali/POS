'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/app'

// ─── Types ────────────────────────────────────────────────────────────────────

export type Unit = Tables<'units'>
export type UnitInsert = TablesInsert<'units'>
export type UnitUpdate = TablesUpdate<'units'>

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useUnits() {
  const supabase = createClient()

  const [units, setUnits] = useState<Unit[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchUnits = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    setError(null)
    try {
      const { data, error: fetchError } = await supabase
        .from('units')
        .select('*')
        .order('name', { ascending: true })

      if (fetchError) {
        const msg = `Gagal memuat satuan: ${fetchError.message}`
        console.error('[useUnits] fetchUnits:', fetchError)
        setError(msg)
        return
      }

      setUnits(data ?? [])
    } catch (err) {
      const msg = 'Terjadi kesalahan saat memuat satuan'
      console.error('[useUnits] fetchUnits unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Create ─────────────────────────────────────────────────────────────────

  const createUnit = useCallback(async (data: UnitInsert): Promise<boolean> => {
    setIsLoading(true)
    setError(null)
    try {
      const { error: insertError } = await supabase
        .from('units')
        .insert(data)

      if (insertError) {
        const msg = `Gagal membuat satuan: ${insertError.message}`
        console.error('[useUnits] createUnit:', insertError)
        setError(msg)
        return false
      }

      await fetchUnits()
      return true
    } catch (err) {
      const msg = 'Terjadi kesalahan saat membuat satuan'
      console.error('[useUnits] createUnit unexpected:', err)
      setError(msg)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [fetchUnits]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Update ─────────────────────────────────────────────────────────────────

  const updateUnit = useCallback(
    async (id: string, data: UnitUpdate): Promise<boolean> => {
      setIsLoading(true)
      setError(null)
      try {
        const { error: updateError } = await supabase
          .from('units')
          .update({ ...data, updated_at: undefined })
          .eq('id', id)

        if (updateError) {
          const msg = `Gagal memperbarui satuan: ${updateError.message}`
          console.error('[useUnits] updateUnit:', updateError)
          setError(msg)
          return false
        }

        await fetchUnits()
        return true
      } catch (err) {
        const msg = 'Terjadi kesalahan saat memperbarui satuan'
        console.error('[useUnits] updateUnit unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [fetchUnits] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // ── Delete ─────────────────────────────────────────────────────────────────
  // Check dependencies before hard-deleting. If the unit is referenced by
  // product_units or products (as base unit), refuse and return false.

  const deleteUnit = useCallback(async (id: string): Promise<boolean> => {
    setIsLoading(true)
    setError(null)
    try {
      // Check product_units dependency
      const { count: puCount, error: puError } = await supabase
        .from('product_units')
        .select('id', { count: 'exact', head: true })
        .eq('unit_id', id)

      if (puError) {
        console.error('[useUnits] deleteUnit - check product_units:', puError)
        setError('Gagal memeriksa dependensi satuan di produk')
        return false
      }

      if ((puCount ?? 0) > 0) {
        setError(
          'Satuan tidak dapat dihapus karena masih digunakan oleh produk. Nonaktifkan saja.'
        )
        return false
      }

      // Check products.base_unit_id dependency
      const { count: prodCount, error: prodError } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('base_unit_id', id)

      if (prodError) {
        console.error('[useUnits] deleteUnit - check products:', prodError)
        setError('Gagal memeriksa dependensi satuan di produk')
        return false
      }

      if ((prodCount ?? 0) > 0) {
        setError(
          'Satuan tidak dapat dihapus karena masih digunakan sebagai satuan dasar produk.'
        )
        return false
      }

      // Check grn_items dependency
      const { count: grnCount, error: grnError } = await supabase
        .from('grn_items')
        .select('id', { count: 'exact', head: true })
        .eq('unit_id', id)

      if (grnError) {
        console.error('[useUnits] deleteUnit - check grn_items:', grnError)
        setError('Gagal memeriksa dependensi satuan di penerimaan barang')
        return false
      }

      if ((grnCount ?? 0) > 0) {
        setError(
          'Satuan tidak dapat dihapus karena sudah digunakan dalam penerimaan barang.'
        )
        return false
      }

      // Check sales_transaction_items dependency
      const { count: stiCount, error: stiError } = await supabase
        .from('sales_transaction_items')
        .select('id', { count: 'exact', head: true })
        .eq('unit_id', id)

      if (stiError) {
        console.error('[useUnits] deleteUnit - check sales_transaction_items:', stiError)
        setError('Gagal memeriksa dependensi satuan di transaksi penjualan')
        return false
      }

      if ((stiCount ?? 0) > 0) {
        setError(
          'Satuan tidak dapat dihapus karena sudah digunakan dalam transaksi penjualan.'
        )
        return false
      }

      // No dependencies — safe to hard delete
      const { error: deleteError } = await supabase
        .from('units')
        .delete()
        .eq('id', id)

      if (deleteError) {
        const msg = `Gagal menghapus satuan: ${deleteError.message}`
        console.error('[useUnits] deleteUnit:', deleteError)
        setError(msg)
        return false
      }

      setUnits((prev) => prev.filter((u) => u.id !== id))
      return true
    } catch (err) {
      const msg = 'Terjadi kesalahan saat menghapus satuan'
      console.error('[useUnits] deleteUnit unexpected:', err)
      setError(msg)
      return false
    } finally {
      setIsLoading(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived ────────────────────────────────────────────────────────────────

  const activeUnits = useMemo(
    () => units.filter((u) => u.is_active !== false),
    [units]
  )

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchUnits()
  }, [fetchUnits])

  // ── Return ─────────────────────────────────────────────────────────────────

  return {
    units,
    activeUnits,
    isLoading,
    error,
    fetchUnits,
    createUnit,
    updateUnit,
    deleteUnit,
  }
}
