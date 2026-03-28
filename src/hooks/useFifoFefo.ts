'use client'

import { useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/app'

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ProductBatch = Tables<'product_batches'>

export interface BatchAllocationItem {
  batchId: string
  batchNumber: string
  quantityTaken: number
  remainingAfter: number
  purchasePrice: number
  expireDate: string | null
  receivedDate: string
}

export interface AllocationResult {
  success: boolean
  allocations: BatchAllocationItem[]
  totalAllocated: number
  shortfall: number
  message?: string
}

export type StockMethod = 'FIFO' | 'FEFO'

// ─── Inline FIFO / FEFO engine ────────────────────────────────────────────────
// Used as a fallback when the DB RPC is unavailable, and as the canonical
// client-side algorithm.

function allocateBatchesEngine(
  batches: ProductBatch[],
  requiredQty: number,
  method: StockMethod
): AllocationResult {
  // Sort batches according to the chosen method
  const sorted = [...batches].sort((a, b) => {
    if (method === 'FEFO') {
      // Earliest-expire first; batches with no expire date go last
      if (a.expire_date == null && b.expire_date == null) return 0
      if (a.expire_date == null) return 1
      if (b.expire_date == null) return -1
      return new Date(a.expire_date).getTime() - new Date(b.expire_date).getTime()
    }
    // FIFO – oldest received first
    return new Date(a.received_date).getTime() - new Date(b.received_date).getTime()
  })

  const allocations: BatchAllocationItem[] = []
  let remaining = requiredQty

  for (const batch of sorted) {
    if (remaining <= 0) break
    if ((batch.remaining_qty ?? 0) <= 0) continue

    const take = Math.min(batch.remaining_qty, remaining)
    remaining -= take

    allocations.push({
      batchId: batch.id,
      batchNumber: batch.batch_number,
      quantityTaken: take,
      remainingAfter: batch.remaining_qty - take,
      purchasePrice: batch.purchase_price,
      expireDate: batch.expire_date ?? null,
      receivedDate: batch.received_date,
    })
  }

  const totalAllocated = requiredQty - remaining

  return {
    success: remaining === 0,
    allocations,
    totalAllocated,
    shortfall: remaining,
    message:
      remaining > 0
        ? `Stok tidak mencukupi. Kekurangan: ${remaining} unit`
        : undefined,
  }
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useFifoFefo() {
  // ── Get available batches ──────────────────────────────────────────────────
  // Fetches batches with remaining_qty > 0.
  // The method parameter controls the sort order (FIFO = by received_date,
  // FEFO = by expire_date). Pass undefined to skip sorting.

  const getAvailableBatches = useCallback(
    async (
      productId: string,
      method?: StockMethod
    ): Promise<ProductBatch[]> => {
      const supabase = createClient()
      try {
        let query = supabase
          .from('product_batches')
          .select('*')
          .eq('product_id', productId)
          .eq('status', 'active')
          .gt('remaining_qty', 0)

        // Apply DB-level sort when method is known
        if (method === 'FEFO') {
          // Nulls (no expire date) sort to end
          query = query
            .order('expire_date', { ascending: true, nullsFirst: false })
            .order('received_date', { ascending: true })
        } else {
          // Default / FIFO: oldest stock first
          query = query.order('received_date', { ascending: true })
        }

        const { data, error } = await query

        if (error) {
          console.error('[useFifoFefo] getAvailableBatches:', error.message)
          return []
        }

        return data ?? []
      } catch (err) {
        console.error('[useFifoFefo] getAvailableBatches unexpected:', err)
        return []
      }
    },
    []
  )

  // ── Allocate stock ─────────────────────────────────────────────────────────
  // First tries the Supabase DB function for authoritative allocation.
  // Falls back to the client-side engine if the RPC is unavailable.

  const allocateStock = useCallback(
    async (
      productId: string,
      requiredQty: number,
      method: StockMethod = 'FIFO'
    ): Promise<AllocationResult> => {
      const supabase = createClient()
      try {
        // Attempt DB-native RPC (handles race conditions server-side)
        const { data: rpcData, error: rpcError } = await supabase.rpc(
          'get_product_batches_fifo_fefo',
          {
            p_product_id: productId,
            p_quantity: requiredQty,
            p_method: method,
          }
        )

        if (!rpcError && rpcData) {
          const rows = rpcData as Array<{
            batch_id: string
            batch_number: string
            taken_qty: number
            available_qty: number
            purchase_price: number
            expire_date: string | null
          }>

          const totalAllocated = rows.reduce((sum, r) => sum + r.taken_qty, 0)
          const shortfall = requiredQty - totalAllocated

          const allocations: BatchAllocationItem[] = rows.map((r) => ({
            batchId: r.batch_id,
            batchNumber: r.batch_number,
            quantityTaken: r.taken_qty,
            remainingAfter: r.available_qty - r.taken_qty,
            purchasePrice: r.purchase_price,
            expireDate: r.expire_date ?? null,
            receivedDate: '', // not returned by RPC
          }))

          return {
            success: shortfall === 0,
            allocations,
            totalAllocated,
            shortfall,
            message:
              shortfall > 0
                ? `Stok tidak mencukupi. Kekurangan: ${shortfall} unit`
                : undefined,
          }
        }

        // RPC failed – fall back to client-side engine
        console.warn(
          '[useFifoFefo] allocateStock RPC unavailable, using client-side engine:',
          rpcError?.message
        )

        const batches = await getAvailableBatches(productId, method)
        return allocateBatchesEngine(batches, requiredQty, method)
      } catch (err) {
        console.error('[useFifoFefo] allocateStock unexpected:', err)
        // Last-resort: still try client-side
        try {
          const batches = await getAvailableBatches(productId, method)
          return allocateBatchesEngine(batches, requiredQty, method)
        } catch {
          return {
            success: false,
            allocations: [],
            totalAllocated: 0,
            shortfall: requiredQty,
            message: 'Gagal mengalokasikan stok',
          }
        }
      }
    },
    [getAvailableBatches]
  )

  // ── Get category stock method ──────────────────────────────────────────────
  // Returns the stock method for a category. Falls back to the global setting
  // stored in the `settings` table (key: 'default_stock_method').

  const getCategoryStockMethod = useCallback(
    async (categoryId: string): Promise<StockMethod> => {
      const supabase = createClient()
      try {
        // 1. Try category-level setting
        const { data: category, error: catError } = await supabase
          .from('categories')
          .select('stock_method')
          .eq('id', categoryId)
          .single()

        if (!catError && category?.stock_method) {
          return category.stock_method as StockMethod
        }

        // 2. Fall back to global settings table
        const { data: setting, error: settingError } = await supabase
          .from('settings')
          .select('value')
          .eq('key', 'default_stock_method')
          .maybeSingle()

        if (!settingError && setting?.value) {
          const val = String(setting.value).toUpperCase()
          if (val === 'FEFO') return 'FEFO'
        }

        // 3. Hard default
        return 'FIFO'
      } catch (err) {
        console.error('[useFifoFefo] getCategoryStockMethod unexpected:', err)
        return 'FIFO'
      }
    },
    []
  )

  // ── Get total available stock ──────────────────────────────────────────────
  // Convenience helper: returns the sum of remaining_qty across all active batches.

  const getTotalAvailableStock = useCallback(
    async (productId: string): Promise<number> => {
      const supabase = createClient()
      try {
        const { data, error } = await supabase
          .from('product_batches')
          .select('remaining_qty')
          .eq('product_id', productId)
          .eq('status', 'active')
          .gt('remaining_qty', 0)

        if (error) {
          console.error('[useFifoFefo] getTotalAvailableStock:', error.message)
          return 0
        }

        return (data ?? []).reduce((sum, b) => sum + (b.remaining_qty ?? 0), 0)
      } catch (err) {
        console.error('[useFifoFefo] getTotalAvailableStock unexpected:', err)
        return 0
      }
    },
    []
  )

  // ── Check expiring batches ─────────────────────────────────────────────────
  // Returns batches expiring within `daysAhead` days.

  const getExpiringBatches = useCallback(
    async (
      productId: string,
      daysAhead: number = 30
    ): Promise<ProductBatch[]> => {
      const supabase = createClient()
      try {
        const cutoff = new Date()
        cutoff.setDate(cutoff.getDate() + daysAhead)
        const cutoffStr = cutoff.toISOString().split('T')[0]

        const { data, error } = await supabase
          .from('product_batches')
          .select('*')
          .eq('product_id', productId)
          .eq('status', 'active')
          .gt('remaining_qty', 0)
          .not('expire_date', 'is', null)
          .lte('expire_date', cutoffStr)
          .order('expire_date', { ascending: true })

        if (error) {
          console.error('[useFifoFefo] getExpiringBatches:', error.message)
          return []
        }

        return data ?? []
      } catch (err) {
        console.error('[useFifoFefo] getExpiringBatches unexpected:', err)
        return []
      }
    },
    []
  )

  return {
    getAvailableBatches,
    allocateStock,
    getCategoryStockMethod,
    getTotalAvailableStock,
    getExpiringBatches,
  }
}
