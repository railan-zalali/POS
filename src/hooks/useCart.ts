'use client'

import { useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useCartStore } from '@/stores/cartStore'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StockCheckResult {
  available: number
  sufficient: boolean
  batches: Array<{
    batchId: string
    batchNumber: string
    remainingQty: number
    expireDate: string | null
    purchasePrice: number
  }>
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useCart() {
  const supabase = createClient()

  // Re-export everything from the underlying cart store
  const store = useCartStore()

  const {
    items,
    customerId,
    customerName,
    discountTotal,
    discountType,
    notes,
    drafts,
    addItem,
    removeItem,
    updateQuantity,
    updateDiscount,
    updatePrice,
    setCustomer,
    setDiscountTotal,
    setNotes,
    clearCart,
    getSubtotal,
    getDiscountAmount,
    getTaxAmount,
    getTotal,
    getItemCount,
    saveDraft,
    loadDraft,
    deleteDraft,
  } = store

  // ── Derived ────────────────────────────────────────────────────────────────

  const isCartEmpty = items.length === 0

  // ── Stock Check ────────────────────────────────────────────────────────────
  // Queries product_batches to get total available stock (FIFO/FEFO aware).
  // Returns aggregated available qty and per-batch detail so callers can
  // decide how to allocate without fetching batches again.

  const stockCheck = useCallback(
    async (
      productId: string,
      requiredQty: number
    ): Promise<StockCheckResult> => {
      try {
        const { data, error } = await supabase
          .from('product_batches')
          .select(
            'id, batch_number, remaining_qty, expire_date, purchase_price, received_date'
          )
          .eq('product_id', productId)
          .eq('status', 'active')
          .gt('remaining_qty', 0)
          .order('received_date', { ascending: true }) // FIFO default order

        if (error) {
          console.error('[useCart] stockCheck query error:', error.message)
          return { available: 0, sufficient: false, batches: [] }
        }

        const batchList = data ?? []

        const available = batchList.reduce(
          (sum, b) => sum + (b.remaining_qty ?? 0),
          0
        )

        const batches = batchList.map((b) => ({
          batchId: b.id,
          batchNumber: b.batch_number,
          remainingQty: b.remaining_qty ?? 0,
          expireDate: b.expire_date ?? null,
          purchasePrice: b.purchase_price ?? 0,
        }))

        return {
          available,
          sufficient: available >= requiredQty,
          batches,
        }
      } catch (err) {
        console.error('[useCart] stockCheck unexpected error:', err)
        return { available: 0, sufficient: false, batches: [] }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // ── Batch-check all items in cart ──────────────────────────────────────────
  // Convenience: validate every item in the current cart against live stock.
  // Returns a map of productId → StockCheckResult.

  const validateCartStock = useCallback(async (): Promise<
    Record<string, StockCheckResult>
  > => {
    const results: Record<string, StockCheckResult> = {}

    // Deduplicate by productId (same product can appear with different units)
    const uniqueProductIds = [...new Set(items.map((i) => i.productId))]

    await Promise.all(
      uniqueProductIds.map(async (productId) => {
        const totalRequired = items
          .filter((i) => i.productId === productId)
          .reduce((sum, i) => sum + i.quantity, 0)

        results[productId] = await stockCheck(productId, totalRequired)
      })
    )

    return results
  }, [items, stockCheck])

  // ── Return ─────────────────────────────────────────────────────────────────

  return {
    // State
    items,
    customerId,
    customerName,
    discountTotal,
    discountType,
    notes,
    drafts,

    // Computed
    isCartEmpty,

    // Cart actions
    addItem,
    removeItem,
    updateQuantity,
    updateDiscount,
    updatePrice,
    setCustomer,
    setDiscountTotal,
    setNotes,
    clearCart,

    // Computed totals
    getSubtotal,
    getDiscountAmount,
    getTaxAmount,
    getTotal,
    getItemCount,

    // Draft management
    saveDraft,
    loadDraft,
    deleteDraft,

    // Stock helpers
    stockCheck,
    validateCartStock,
  }
}
