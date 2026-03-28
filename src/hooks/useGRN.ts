'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/app'

// ─── Types ────────────────────────────────────────────────────────────────────

export type GRN = Tables<'goods_receipt_notes'>
export type GRNItem = Tables<'grn_items'>
export type GRNStatus = NonNullable<GRN['status']>

export interface GRNWithItems extends GRN {
  grn_items: GRNItem[]
  supplier_profile?: {
    name: string
    address: string | null
    phone: string | null
    pic_name: string | null
  } | null
  received_by_profile?: {
    full_name: string
  } | null
}

export interface GRNFilters {
  supplierId?: string
  status?: string
  dateRange?: {
    from: Date
    to: Date
  }
}

export interface CreateGRNItemPayload {
  productId: string
  productName: string
  productCode?: string
  unitId: string
  unitName: string
  quantityOrdered?: number
  quantityReceived: number
  unitPrice: number
  subtotal: number
  batchNumber?: string
  expireDate?: string
  notes?: string
  poItemId?: string
}

export interface CreateGRNPayload {
  poId?: string
  poNumber?: string
  supplierId: string
  supplierName: string
  receivedDate: string
  items: CreateGRNItemPayload[]
  totalAmount: number
  notes?: string
  receivedBy: string
  proofUrls?: string[]
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useGRN() {
  const [grnList, setGrnList] = useState<GRN[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchGRNs = useCallback(async (filters?: GRNFilters): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('goods_receipt_notes')
        .select('*', { count: 'exact' })
        .order('received_date', { ascending: false })
        .order('created_at', { ascending: false })

      if (filters?.supplierId) {
        query = query.eq('supplier_id', filters.supplierId)
      }

      if (filters?.status) {
        query = query.eq('status', filters.status as GRNStatus)
      }

      if (filters?.dateRange?.from) {
        query = query.gte(
          'received_date',
          filters.dateRange.from.toISOString().split('T')[0]
        )
      }

      if (filters?.dateRange?.to) {
        query = query.lte(
          'received_date',
          filters.dateRange.to.toISOString().split('T')[0]
        )
      }

      const { data, error: fetchError, count } = await query

      if (fetchError) {
        console.error('[useGRN] fetchGRNs:', fetchError.message)
        setError(fetchError.message)
        return
      }

      setGrnList(data ?? [])
      setTotalCount(count ?? 0)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat data penerimaan barang'
      console.error('[useGRN] fetchGRNs unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // ── Get single GRN with items ──────────────────────────────────────────────

  const getGRN = useCallback(
    async (id: string): Promise<GRNWithItems | null> => {
      const supabase = createClient()
      try {
        const { data, error: fetchError } = await supabase
          .from('goods_receipt_notes')
          .select(
            `
            *,
            supplier_profile:suppliers!goods_receipt_notes_supplier_id_fkey (
              name,
              address,
              phone,
              pic_name
            ),
            received_by_profile:user_profiles!goods_receipt_notes_received_by_fkey (
              full_name
            ),
            grn_items (
              id,
              product_id,
              product_name,
              unit_id,
              unit_name,
              quantity_ordered,
              quantity_received,
              unit_price,
              subtotal,
              batch_number,
              expire_date,
              notes,
              po_item_id
            )
          `
          )
          .eq('id', id)
          .single()

        if (fetchError) {
          console.error('[useGRN] getGRN:', fetchError.message)
          return null
        }

        return data as unknown as GRNWithItems
      } catch (err) {
        console.error('[useGRN] getGRN unexpected:', err)
        return null
      }
    },
    []
  )

  // ── Create GRN ─────────────────────────────────────────────────────────────
  // Full side-effect chain:
  //   1. Generate GRN number via DB function
  //   2. Insert goods_receipt_notes header
  //   3. For each item:
  //      3a. Insert grn_items row
  //      3b. Create a new product_batches entry
  //      3c. Update products.current_stock (+= qty received)
  //      3d. Log a stock_movements entry (purchase_in)
  //   4. If linked to a PO: recalculate and update PO status
  //      (partial_received vs fully_received)

  const createGRN = useCallback(
    async (
      payload: CreateGRNPayload
    ): Promise<{ id: string; grnNumber: string } | null> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // ── Step 1: Generate GRN number ────────────────────────────────────
        const rpcPayload: Record<string, unknown> = {
          p_po_id: payload.poId ?? null,
          p_po_number: payload.poNumber ?? null,
          p_supplier_id: payload.supplierId,
          p_supplier_name: payload.supplierName,
          p_received_date: payload.receivedDate,
          p_total_amount: payload.totalAmount,
          p_notes: payload.notes ?? null,
          p_received_by: payload.receivedBy,
          p_proof_urls: payload.proofUrls ?? [],
          p_items: payload.items.map((item) => ({
            product_id: item.productId,
            product_name: item.productName,
            product_code: item.productCode ?? null,
            unit_id: item.unitId,
            unit_name: item.unitName,
            quantity_ordered: item.quantityOrdered ?? null,
            quantity_received: item.quantityReceived,
            unit_price: item.unitPrice,
            subtotal: item.subtotal,
            batch_number: item.batchNumber ?? null,
            expire_date: item.expireDate ?? null,
            notes: item.notes ?? null,
            po_item_id: item.poItemId ?? null,
          })),
        }

        const { data, error: rpcError } = await supabase.rpc(
          'create_grn_atomic',
          rpcPayload as never,
        )

        if (rpcError) {
          console.error('[useGRN] createGRN RPC:', rpcError.message)
          setError(rpcError.message)
          return null
        }

        const result = Array.isArray(data) ? data[0] : data
        if (!result) {
          setError('Gagal menyimpan penerimaan barang')
          return null
        }

        await fetchGRNs()
        return {
          id: (result as { id: string; grn_number: string }).id,
          grnNumber: (result as { id: string; grn_number: string }).grn_number,
        }

        /*

        const { data: grnNumber, error: grnNumError } = await supabase.rpc(
          'get_next_invoice_number',
          { p_prefix: 'GRN', p_length: 4 }
        )

        if (grnNumError || !grnNumber) {
          console.error('[useGRN] createGRN – GRN number gen:', grnNumError?.message)
          setError('Gagal membuat nomor penerimaan barang')
          return null
        }

        const grnNumberStr = grnNumber as string

        // ── Step 2: Determine GRN status (partial vs complete) ─────────────
        // A GRN is complete when all items received match ordered quantities.
        // If no PO is linked, default to complete.
        let grnStatus: GRNStatus = 'complete'

        if (payload.poId) {
          const hasShortage = payload.items.some(
            (item) =>
              item.quantityOrdered != null &&
              item.quantityReceived < item.quantityOrdered
          )
          grnStatus = hasShortage ? 'partial' : 'complete'
        }

        // ── Step 3: Insert GRN header ──────────────────────────────────────
        const grnInsert: TablesInsert<'goods_receipt_notes'> = {
          grn_number: grnNumberStr,
          po_id: payload.poId ?? null,
          po_number: payload.poNumber ?? null,
          supplier_id: payload.supplierId,
          supplier_name: payload.supplierName,
          received_date: payload.receivedDate,
          total_amount: payload.totalAmount,
          status: grnStatus,
          proof_urls: payload.proofUrls ?? null,
          notes: payload.notes ?? null,
          received_by: payload.receivedBy,
        }

        const { data: grnData, error: grnInsertError } = await supabase
          .from('goods_receipt_notes')
          .insert(grnInsert)
          .select('id')
          .single()

        if (grnInsertError || !grnData) {
          console.error(
            '[useGRN] createGRN – insert GRN header:',
            grnInsertError?.message
          )
          setError(grnInsertError?.message ?? 'Gagal menyimpan penerimaan barang')
          return null
        }

        const grnId = grnData.id

        // ── Step 4: Process each item ──────────────────────────────────────
        for (const item of payload.items) {
          // 4a. Insert grn_items row ─────────────────────────────────────────
          const grnItemInsert: TablesInsert<'grn_items'> = {
            grn_id: grnId,
            product_id: item.productId,
            product_name: item.productName,
            unit_id: item.unitId,
            unit_name: item.unitName,
            quantity_ordered: item.quantityOrdered ?? null,
            quantity_received: item.quantityReceived,
            unit_price: item.unitPrice,
            subtotal: item.subtotal,
            batch_number: item.batchNumber ?? null,
            expire_date: item.expireDate ?? null,
            notes: item.notes ?? null,
            po_item_id: item.poItemId ?? null,
          }

          const { error: grnItemError } = await supabase
            .from('grn_items')
            .insert(grnItemInsert)

          if (grnItemError) {
            console.error(
              '[useGRN] createGRN – insert grn_item:',
              grnItemError.message
            )
            // Log but continue; the GRN header is already committed
          }

          // 4b. Generate a batch number if not provided ───────────────────────
          const batchNumber =
            item.batchNumber ??
            `BATCH-${grnNumberStr}-${normalizeBatchSegment(
              item.productCode ?? item.productName ?? item.productId,
            )}`

          // 4b. Create product_batches entry ─────────────────────────────────
          const batchInsert: TablesInsert<'product_batches'> = {
            product_id: item.productId,
            unit_id: item.unitId,
            batch_number: batchNumber,
            received_date: payload.receivedDate,
            expire_date: item.expireDate ?? null,
            purchase_price: item.unitPrice,
            initial_qty: item.quantityReceived,
            remaining_qty: item.quantityReceived,
            status: 'active',
            grn_id: grnId,
          }

          const { data: batchData, error: batchInsertError } = await supabase
            .from('product_batches')
            .insert(batchInsert)
            .select('id')
            .single()

          if (batchInsertError) {
            console.error(
              '[useGRN] createGRN – insert product_batch:',
              batchInsertError.message
            )
          }

          const batchId = batchData?.id ?? null

          // 4c. Update products.current_stock ────────────────────────────────
          const { data: productData, error: productFetchError } = await supabase
            .from('products')
            .select('current_stock')
            .eq('id', item.productId)
            .single()

          if (productFetchError || !productData) {
            console.error(
              '[useGRN] createGRN – fetch product stock:',
              productFetchError?.message
            )
          } else {
            const stockBefore = productData.current_stock ?? 0
            const newStock = stockBefore + item.quantityReceived

            const { error: stockUpdateError } = await supabase
              .from('products')
              .update({
                current_stock: newStock,
                updated_at: new Date().toISOString(),
              })
              .eq('id', item.productId)

            if (stockUpdateError) {
              console.error(
                '[useGRN] createGRN – update product stock:',
                stockUpdateError.message
              )
            }
          }

          // 4d. Log stock_movements (purchase_in) ────────────────────────────
          const { error: movementError } = await supabase
            .from('stock_movements')
            .insert({
              product_id: item.productId,
              product_name: item.productName,
              unit_id: item.unitId,
              movement_type: 'purchase_in',
              quantity: item.quantityReceived,
              stock_before: productData?.current_stock ?? 0,
              stock_after: (productData?.current_stock ?? 0) + item.quantityReceived,
              batch_id: batchId,
              reference_type: 'grn',
              reference_id: grnId,
              reference_number: grnNumberStr,
              notes: `Penerimaan barang: ${grnNumberStr}${payload.poNumber ? ` (PO: ${payload.poNumber})` : ''}`,
              created_by: payload.receivedBy,
            })

          if (movementError) {
            console.error(
              '[useGRN] createGRN – log stock movement:',
              movementError.message
            )
          }

          // 4e. If linked to a PO item, update quantity_received ─────────────
          if (item.poItemId) {
            const { data: existingPoItem, error: poItemFetchError } = await supabase
              .from('purchase_order_items')
              .select('quantity_received')
              .eq('id', item.poItemId)
              .single()

            if (poItemFetchError) {
              console.error(
                '[useGRN] createGRN – fetch PO item qty:',
                poItemFetchError.message
              )
            }

            const currentReceived = existingPoItem?.quantity_received ?? 0
            const { error: poItemUpdateError } = await supabase
              .from('purchase_order_items')
              .update({ quantity_received: currentReceived + item.quantityReceived })
              .eq('id', item.poItemId)

            if (poItemUpdateError) {
              console.error(
                '[useGRN] createGRN – update PO item qty:',
                poItemUpdateError.message
              )
            }
          }
        }

        // ── Step 5: Update PO status ───────────────────────────────────────
        if (payload.poId) {
          await _recalculateAndUpdatePOStatus(supabase, payload.poId)
        }

        // Refresh local list
        await fetchGRNs()

        return { id: grnId, grnNumber: grnNumberStr }
        */
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal membuat penerimaan barang'
        console.error('[useGRN] createGRN unexpected:', err)
        setError(msg)
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [fetchGRNs]
  )

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchGRNs()
  }, [fetchGRNs])

  // ── Computed ───────────────────────────────────────────────────────────────

  const completeGRNs = grnList.filter((g) => g.status === 'complete')
  const partialGRNs = grnList.filter((g) => g.status === 'partial')

  return {
    grnList,
    completeGRNs,
    partialGRNs,
    totalCount,
    isLoading,
    error,
    fetchGRNs,
    getGRN,
    createGRN,
  }
}

/*
function normalizeBatchSegment(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Recalculates the aggregate received quantities for a PO and updates its
 * status to `partial_received` or `fully_received`.
 *
 * The function is intentionally placed outside the hook (module-level) to
 * avoid re-creation on every render and to be reusable in other hooks
 * (e.g., usePurchases).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function _recalculateAndUpdatePOStatus(
  // Accept the Supabase client as a parameter so this function doesn't
  // need to call createClient() itself (avoids multiple instances).
  supabase: ReturnType<typeof createClient>,
  poId: string
): Promise<void> {
  try {
    // Fetch all items on this PO
    const { data: poItems, error: poItemsError } = await supabase
      .from('purchase_order_items')
      .select('quantity_ordered, quantity_received')
      .eq('po_id', poId)

    if (poItemsError || !poItems || poItems.length === 0) {
      console.error(
        '[useGRN] _recalculateAndUpdatePOStatus – fetch PO items:',
        poItemsError?.message
      )
      return
    }

    const totalOrdered = poItems.reduce(
      (sum, item) => sum + (item.quantity_ordered ?? 0),
      0
    )
    const totalReceived = poItems.reduce(
      (sum, item) => sum + (item.quantity_received ?? 0),
      0
    )

    let newStatus: 'partial_received' | 'fully_received'

    if (totalReceived >= totalOrdered) {
      newStatus = 'fully_received'
    } else {
      newStatus = 'partial_received'
    }

    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', poId)

    if (updateError) {
      console.error(
        '[useGRN] _recalculateAndUpdatePOStatus – update PO:',
        updateError.message
      )
    }
  } catch (err) {
    console.error('[useGRN] _recalculateAndUpdatePOStatus unexpected:', err)
  }
}
