'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/app'

// ─── Local type aliases ──────────────────────────────────────────────────────

export type Supplier = Tables<'suppliers'>
export type SupplierInsert = TablesInsert<'suppliers'>
export type SupplierUpdate = TablesUpdate<'suppliers'>

export type SupplierProduct = Tables<'products'> & {
  product_suppliers: Array<{
    is_primary: boolean | null
    purchase_price: number | null
    supplier_product_code: string | null
  }>
}

export interface SupplierFilters {
  search?: string
  isActive?: boolean
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useSuppliers() {
  const supabase = createClient()

  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchSuppliers = useCallback(
    async (filters?: SupplierFilters): Promise<void> => {
      setIsLoading(true)
      setError(null)
      try {
        let query = supabase
          .from('suppliers')
          .select('*')
          .order('name', { ascending: true })

        if (filters?.search) {
          const term = filters.search
          query = query.or(
            `name.ilike.%${term}%,code.ilike.%${term}%,pic_name.ilike.%${term}%,phone.ilike.%${term}%`
          )
        }

        if (filters?.isActive !== undefined) {
          query = query.eq('is_active', filters.isActive)
        }

        const { data, error: fetchError } = await query

        if (fetchError) {
          console.error('[useSuppliers] fetchSuppliers:', fetchError.message)
          setError(fetchError.message)
          return
        }

        setSuppliers(data ?? [])
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data supplier'
        console.error('[useSuppliers] fetchSuppliers unexpected:', err)
        setError(msg)
      } finally {
        setIsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Create ─────────────────────────────────────────────────────────────────

  const createSupplier = useCallback(
    async (data: SupplierInsert): Promise<boolean> => {
      setIsLoading(true)
      setError(null)
      try {
        const { error: insertError } = await supabase
          .from('suppliers')
          .insert(data)

        if (insertError) {
          console.error('[useSuppliers] createSupplier:', insertError.message)
          setError(insertError.message)
          return false
        }

        await fetchSuppliers()
        return true
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuat supplier'
        console.error('[useSuppliers] createSupplier unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [fetchSuppliers] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // ── Update ─────────────────────────────────────────────────────────────────

  const updateSupplier = useCallback(
    async (id: string, data: SupplierUpdate): Promise<boolean> => {
      setIsLoading(true)
      setError(null)
      try {
        const { error: updateError } = await supabase
          .from('suppliers')
          .update({ ...data, updated_at: new Date().toISOString() })
          .eq('id', id)

        if (updateError) {
          console.error('[useSuppliers] updateSupplier:', updateError.message)
          setError(updateError.message)
          return false
        }

        // Optimistic local update
        setSuppliers((prev) =>
          prev.map((s) =>
            s.id === id ? { ...s, ...data, updated_at: new Date().toISOString() } : s
          )
        )
        return true
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengupdate supplier'
        console.error('[useSuppliers] updateSupplier unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Delete ─────────────────────────────────────────────────────────────────

  const deleteSupplier = useCallback(
    async (id: string): Promise<boolean> => {
      setIsLoading(true)
      setError(null)
      try {
        // Guard: check if supplier is referenced by any product
        const { count, error: countError } = await supabase
          .from('product_suppliers')
          .select('id', { count: 'exact', head: true })
          .eq('supplier_id', id)

        if (countError) {
          console.error('[useSuppliers] deleteSupplier check:', countError.message)
          setError(countError.message)
          return false
        }

        if (count && count > 0) {
          const msg = `Supplier tidak dapat dihapus karena terhubung dengan ${count} produk. Nonaktifkan supplier tersebut.`
          console.error('[useSuppliers] deleteSupplier blocked:', msg)
          setError(msg)
          return false
        }

        // Guard: check if supplier has purchase orders
        const { count: poCount, error: poCountError } = await supabase
          .from('purchase_orders')
          .select('id', { count: 'exact', head: true })
          .eq('supplier_id', id)

        if (poCountError) {
          console.error('[useSuppliers] deleteSupplier PO check:', poCountError.message)
          setError(poCountError.message)
          return false
        }

        if (poCount && poCount > 0) {
          const msg = `Supplier tidak dapat dihapus karena memiliki ${poCount} pesanan pembelian. Nonaktifkan supplier tersebut.`
          console.error('[useSuppliers] deleteSupplier PO blocked:', msg)
          setError(msg)
          return false
        }

        const { error: deleteError } = await supabase
          .from('suppliers')
          .delete()
          .eq('id', id)

        if (deleteError) {
          console.error('[useSuppliers] deleteSupplier:', deleteError.message)
          setError(deleteError.message)
          return false
        }

        setSuppliers((prev) => prev.filter((s) => s.id !== id))
        return true
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus supplier'
        console.error('[useSuppliers] deleteSupplier unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Get supplier products ──────────────────────────────────────────────────

  const getSupplierProducts = useCallback(
    async (supplierId: string): Promise<SupplierProduct[]> => {
      try {
        const { data, error: fetchError } = await supabase
          .from('product_suppliers')
          .select(
            `
            is_primary,
            purchase_price,
            supplier_product_code,
            products (
              id,
              code,
              name,
              description,
              category_id,
              base_unit_id,
              current_stock,
              min_stock,
              purchase_price,
              selling_price,
              image_urls,
              is_active,
              barcode,
              notes,
              created_at,
              updated_at,
              created_by
            )
          `
          )
          .eq('supplier_id', supplierId)
          .eq('products.is_active', true)

        if (fetchError) {
          console.error('[useSuppliers] getSupplierProducts:', fetchError.message)
          return []
        }

        const products = (data ?? [])
          .filter((row) => row.products != null)
          .map((row) => {
            const product = row.products as unknown as Tables<'products'>
            return {
              ...product,
              product_suppliers: [
                {
                  is_primary: row.is_primary,
                  purchase_price: row.purchase_price,
                  supplier_product_code: row.supplier_product_code,
                },
              ],
            } as SupplierProduct
          })

        return products
      } catch (err) {
        console.error('[useSuppliers] getSupplierProducts unexpected:', err)
        return []
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchSuppliers()
  }, [fetchSuppliers])

  // ── Computed ───────────────────────────────────────────────────────────────

  const activeSuppliers = suppliers.filter((s) => s.is_active === true)

  return {
    suppliers,
    activeSuppliers,
    isLoading,
    error,
    fetchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    getSupplierProducts,
  }
}
