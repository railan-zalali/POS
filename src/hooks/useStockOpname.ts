'use client'

import { useCallback, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/app'

export type StockOpnameRow = Tables<'stock_opnames'>
export type StockOpnameItemRow = Tables<'stock_opname_items'>

export interface StockOpnameItemWithRelations extends StockOpnameItemRow {
  products?: {
    code: string
    name: string
    current_stock: number | null
    min_stock: number | null
    categories?: {
      name: string
    } | null
  } | null
  units?: {
    name: string
    symbol: string
  } | null
}

export interface StockOpnameWithItems extends StockOpnameRow {
  stock_opname_items: StockOpnameItemWithRelations[]
  created_by_profile?: { full_name: string | null } | null
  approved_by_profile?: { full_name: string | null } | null
}

export interface StockOpnameCreateItem {
  product_id: string
  unit_id?: string | null
  system_stock: number
  actual_stock: number
  notes?: string | null
}

export interface StockOpnameCreatePayload {
  opname_date: string
  notes?: string | null
  created_by: string
  items: StockOpnameCreateItem[]
}

export interface StockOpnameFilters {
  search?: string
  status?: string
  page?: number
  pageSize?: number
}

export function useStockOpname() {
  const [stockOpnames, setStockOpnames] = useState<StockOpnameWithItems[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchStockOpnames = useCallback(async (filters?: StockOpnameFilters) => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const page = filters?.page ?? 1
      const pageSize = filters?.pageSize ?? 20
      const from = (page - 1) * pageSize
      const to = from + pageSize - 1

      let query = supabase
        .from('stock_opnames')
        .select(
          `
            *,
            stock_opname_items (
              *,
              products (
                code,
                name,
                current_stock,
                min_stock,
                categories (
                  name
                )
              ),
              units (
                name,
                symbol
              )
            ),
            created_by_profile:user_profiles!stock_opnames_created_by_fkey (
              full_name
            ),
            approved_by_profile:user_profiles!stock_opnames_approved_by_fkey (
              full_name
            )
          `,
          { count: 'exact' },
        )
        .order('opname_date', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to)

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.search) {
        const term = `%${filters.search}%`
        query = query.or(`opname_number.ilike.${term},notes.ilike.${term}`)
      }

      const { data, error: fetchError, count } = await query

      if (fetchError) {
        throw new Error(fetchError.message)
      }

      setStockOpnames((data ?? []) as unknown as StockOpnameWithItems[])
      setTotalCount(count ?? 0)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat data stok opname'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getStockOpname = useCallback(async (id: string) => {
    const supabase = createClient()

    try {
      const { data, error: fetchError } = await supabase
        .from('stock_opnames')
        .select(
          `
            *,
            stock_opname_items (
              *,
              products (
                code,
                name,
                current_stock,
                min_stock,
                categories (
                  name
                )
              ),
              units (
                name,
                symbol
              )
            ),
            created_by_profile:user_profiles!stock_opnames_created_by_fkey (
              full_name
            ),
            approved_by_profile:user_profiles!stock_opnames_approved_by_fkey (
              full_name
            )
          `,
        )
        .eq('id', id)
        .single()

      if (fetchError) {
        return null
      }

      return data as unknown as StockOpnameWithItems
    } catch {
      return null
    }
  }, [])

  const createStockOpname = useCallback(async (payload: StockOpnameCreatePayload) => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: rpcError } = await supabase.rpc('create_stock_opname_atomic', {
        p_opname_date: payload.opname_date,
        p_created_by: payload.created_by,
        p_items: payload.items as never,
        p_notes: payload.notes ?? null,
      })

      if (rpcError) {
        throw new Error(rpcError.message)
      }

      return (data as { id: string; opname_number: string }[] | null)?.[0] ?? null
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan stok opname'
      setError(message)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    stockOpnames,
    totalCount,
    isLoading,
    error,
    fetchStockOpnames,
    getStockOpname,
    createStockOpname,
  }
}
