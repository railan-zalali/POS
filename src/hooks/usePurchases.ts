'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesUpdate } from '@/types/app'

// ─── Types ────────────────────────────────────────────────────────────────────

export type PurchaseOrder = Tables<'purchase_orders'>
export type PurchaseOrderItem = Tables<'purchase_order_items'>
export type POStatus = PurchaseOrder['status']

export interface PurchaseOrderWithItems extends PurchaseOrder {
  purchase_order_items: PurchaseOrderItem[]
  supplier_profile?: {
    name: string
    address: string | null
    phone: string | null
    pic_name: string | null
  } | null
  created_by_profile?: {
    full_name: string
  } | null
}

export interface POFilters {
  supplierId?: string
  status?: string
  dateRange?: {
    from: Date
    to: Date
  }
}

export interface CreatePOItemPayload {
  productId: string
  productName?: string
  productCode?: string
  unitId?: string
  unitName?: string
  quantityOrdered: number
  unitPrice: number
  subtotal: number
  notes?: string
}

export interface CreatePOPayload {
  supplierId: string
  supplierName: string
  supplierCode?: string
  orderDate?: string
  expectedDeliveryDate?: string
  items: CreatePOItemPayload[]
  subtotal: number
  taxAmount?: number
  totalAmount: number
  notes?: string
  createdBy: string
  status?: POStatus
}

export interface UpdatePODraftPayload extends Omit<CreatePOPayload, 'createdBy' | 'status'> {
  poId: string
  updatedBy: string
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePurchases() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchPurchaseOrders = useCallback(
    async (filters?: POFilters): Promise<void> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        let query = supabase
          .from('purchase_orders')
          .select('*', { count: 'exact' })
          .order('order_date', { ascending: false })
          .order('created_at', { ascending: false })

        if (filters?.supplierId) {
          query = query.eq('supplier_id', filters.supplierId)
        }

        if (filters?.status) {
          query = query.eq('status', filters.status as NonNullable<POStatus>)
        }

        if (filters?.dateRange?.from) {
          query = query.gte(
            'order_date',
            filters.dateRange.from.toISOString().split('T')[0]
          )
        }

        if (filters?.dateRange?.to) {
          query = query.lte(
            'order_date',
            filters.dateRange.to.toISOString().split('T')[0]
          )
        }

        const { data, error: fetchError, count } = await query

        if (fetchError) {
          console.error('[usePurchases] fetchPurchaseOrders:', fetchError.message)
          setError(fetchError.message)
          return
        }

        setPurchaseOrders(data ?? [])
        setTotalCount(count ?? 0)
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat data pesanan pembelian'
        console.error('[usePurchases] fetchPurchaseOrders unexpected:', err)
        setError(msg)
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Get single PO with items ───────────────────────────────────────────────

  const getPurchaseOrder = useCallback(
    async (id: string): Promise<PurchaseOrderWithItems | null> => {
      const supabase = createClient()
      try {
        const { data, error: fetchError } = await supabase
          .from('purchase_orders')
          .select(
            `
            *,
            supplier_profile:suppliers!purchase_orders_supplier_id_fkey (
              name,
              address,
              phone,
              pic_name
            ),
            created_by_profile:user_profiles!purchase_orders_created_by_fkey (
              full_name
            ),
            purchase_order_items (
              id,
              product_id,
              product_name,
              product_code,
              unit_id,
              unit_name,
              quantity_ordered,
              quantity_received,
              unit_price,
              subtotal,
              notes
            )
          `
          )
          .eq('id', id)
          .single()

        if (fetchError) {
          console.error('[usePurchases] getPurchaseOrder:', fetchError.message)
          return null
        }

        return data as unknown as PurchaseOrderWithItems
      } catch (err) {
        console.error('[usePurchases] getPurchaseOrder unexpected:', err)
        return null
      }
    },
    []
  )

  // ── Create PO ──────────────────────────────────────────────────────────────
  // Sequence:
  //   1. Generate PO number via DB function
  //   2. Insert purchase_orders header
  //   3. Insert purchase_order_items (one per item)

  const createPurchaseOrder = useCallback(
    async (
      payload: CreatePOPayload
    ): Promise<{ id: string; poNumber: string } | null> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // ── 1. Generate PO number ───────────────────────────────────────────
        const rpcPayload: Record<string, unknown> = {
          p_supplier_id: payload.supplierId,
          p_supplier_name: payload.supplierName,
          p_order_date: payload.orderDate ?? new Date().toISOString().split('T')[0],
          p_expected_delivery_date: payload.expectedDeliveryDate ?? null,
          p_subtotal: payload.subtotal,
          p_tax_amount: payload.taxAmount ?? 0,
          p_total_amount: payload.totalAmount,
          p_notes: payload.notes ?? null,
          p_created_by: payload.createdBy,
          p_items: payload.items.map((item) => ({
            product_id: item.productId,
            product_name: item.productName ?? null,
            product_code: item.productCode ?? null,
            unit_id: item.unitId ?? null,
            unit_name: item.unitName ?? null,
            quantity_ordered: item.quantityOrdered,
            unit_price: item.unitPrice,
            subtotal: item.subtotal,
            notes: item.notes ?? null,
          })),
        }

        if (payload.supplierCode) {
          rpcPayload.p_supplier_code = payload.supplierCode
        }

        if (payload.status) {
          rpcPayload.p_status = payload.status
        }

        const { data, error: rpcError } = await supabase.rpc(
          'create_purchase_order_atomic',
          rpcPayload as never,
        )

        if (rpcError) {
          console.error('[usePurchases] createPurchaseOrder RPC:', rpcError.message)
          setError(rpcError.message)
          return null
        }

        const result = Array.isArray(data) ? data[0] : data
        if (!result) {
          setError('Gagal menyimpan pesanan pembelian')
          return null
        }

        await fetchPurchaseOrders()
        return {
          id: (result as { id: string; po_number: string }).id,
          poNumber: (result as { id: string; po_number: string }).po_number,
        }

        /*

        const poPrefix = payload.supplierCode
          ? `PO-${normalizePrefixSegment(payload.supplierCode)}`
          : 'PO'

        const { data: poNumber, error: poNumError } = await supabase.rpc(
          'get_next_invoice_number',
          { p_prefix: poPrefix, p_length: 4 }
        )

        if (poNumError || !poNumber) {
          console.error(
            '[usePurchases] createPurchaseOrder – PO number gen:',
            poNumError?.message
          )
          setError('Gagal membuat nomor pesanan pembelian')
          return null
        }

        // ── 2. Insert header ────────────────────────────────────────────────
        const poInsert: TablesInsert<'purchase_orders'> = {
          po_number: poNumber as string,
          supplier_id: payload.supplierId,
          supplier_name: payload.supplierName,
          order_date: payload.orderDate ?? new Date().toISOString().split('T')[0],
          expected_delivery_date: payload.expectedDeliveryDate ?? null,
          subtotal: payload.subtotal,
          tax_amount: payload.taxAmount ?? 0,
          total_amount: payload.totalAmount,
          status: payload.status ?? 'draft',
          notes: payload.notes ?? null,
          created_by: payload.createdBy,
        }

        const { data: poData, error: poInsertError } = await supabase
          .from('purchase_orders')
          .insert(poInsert)
          .select('id')
          .single()

        if (poInsertError || !poData) {
          console.error(
            '[usePurchases] createPurchaseOrder – insert PO:',
            poInsertError?.message
          )
          setError(poInsertError?.message ?? 'Gagal menyimpan pesanan pembelian')
          return null
        }

        const poId = poData.id

        // ── 3. Insert items ─────────────────────────────────────────────────
        if (payload.items.length > 0) {
          const itemRows: TablesInsert<'purchase_order_items'>[] = payload.items.map(
            (item) => ({
              po_id: poId,
              product_id: item.productId,
              product_name: item.productName ?? null,
              product_code: item.productCode ?? null,
              unit_id: item.unitId ?? null,
              unit_name: item.unitName ?? null,
              quantity_ordered: item.quantityOrdered,
              quantity_received: 0,
              unit_price: item.unitPrice,
              subtotal: item.subtotal,
              notes: item.notes ?? null,
            })
          )

          const { error: itemsInsertError } = await supabase
            .from('purchase_order_items')
            .insert(itemRows)

          if (itemsInsertError) {
            console.error(
              '[usePurchases] createPurchaseOrder – insert items:',
              itemsInsertError.message
            )
            // PO header was created; log the error but don't fail entirely
            // In production, this should be wrapped in a DB transaction/RPC
            setError(
              `PO dibuat (${poNumber}) tetapi gagal menyimpan item: ${itemsInsertError.message}`
            )
          }
        }

        await fetchPurchaseOrders()
        return { id: poId, poNumber: poNumber as string }
        */
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal membuat pesanan pembelian'
        console.error('[usePurchases] createPurchaseOrder unexpected:', err)
        setError(msg)
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [fetchPurchaseOrders]
  )

  const updatePurchaseOrderDraft = useCallback(
    async (
      payload: UpdatePODraftPayload
    ): Promise<{ id: string; poNumber: string } | null> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        const rpcPayload: Record<string, unknown> = {
          p_po_id: payload.poId,
          p_updated_by: payload.updatedBy,
          p_supplier_name: payload.supplierName,
          p_order_date: payload.orderDate ?? new Date().toISOString().split('T')[0],
          p_expected_delivery_date: payload.expectedDeliveryDate ?? null,
          p_subtotal: payload.subtotal,
          p_tax_amount: payload.taxAmount ?? 0,
          p_total_amount: payload.totalAmount,
          p_notes: payload.notes ?? null,
          p_items: payload.items.map((item) => ({
            product_id: item.productId,
            product_name: item.productName ?? null,
            product_code: item.productCode ?? null,
            unit_id: item.unitId ?? null,
            unit_name: item.unitName ?? null,
            quantity_ordered: item.quantityOrdered,
            unit_price: item.unitPrice,
            subtotal: item.subtotal,
            notes: item.notes ?? null,
          })),
        }

        const { data, error: rpcError } = await supabase.rpc(
          'update_purchase_order_draft_atomic',
          rpcPayload as never,
        )

        if (rpcError) {
          console.error('[usePurchases] updatePurchaseOrderDraft RPC:', rpcError.message)
          setError(rpcError.message)
          return null
        }

        const result = Array.isArray(data) ? data[0] : data
        if (!result) {
          setError('Gagal mengupdate pesanan pembelian')
          return null
        }

        await fetchPurchaseOrders()
        return {
          id: (result as { id: string; po_number: string }).id,
          poNumber: (result as { id: string; po_number: string }).po_number,
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal mengupdate pesanan pembelian'
        console.error('[usePurchases] updatePurchaseOrderDraft unexpected:', err)
        setError(msg)
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [fetchPurchaseOrders]
  )

  // ── Update PO status ───────────────────────────────────────────────────────

  const updatePOStatus = useCallback(
    async (id: string, status: string): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        const updateData: TablesUpdate<'purchase_orders'> = {
          status: status as NonNullable<POStatus>,
          updated_at: new Date().toISOString(),
        }

        // If approving (submitted → approved), record approval timestamp
        if (status === 'submitted') {
          updateData.approved_at = new Date().toISOString()
        }

        const { error: updateError } = await supabase
          .from('purchase_orders')
          .update(updateData)
          .eq('id', id)

        if (updateError) {
          console.error('[usePurchases] updatePOStatus:', updateError.message)
          setError(updateError.message)
          return false
        }

        // Optimistic local state update
        setPurchaseOrders((prev) =>
          prev.map((po) =>
            po.id === id
              ? {
                  ...po,
                  status: status as NonNullable<POStatus>,
                  updated_at: new Date().toISOString(),
                }
              : po
          )
        )

        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal mengupdate status pesanan'
        console.error('[usePurchases] updatePOStatus unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Cancel PO ──────────────────────────────────────────────────────────────

  const cancelPurchaseOrder = useCallback(
    async (id: string): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // Guard: cannot cancel a fully-received PO
        const { data: po, error: fetchError } = await supabase
          .from('purchase_orders')
          .select('status, po_number')
          .eq('id', id)
          .single()

        if (fetchError || !po) {
          console.error(
            '[usePurchases] cancelPurchaseOrder – fetch:',
            fetchError?.message
          )
          setError('Pesanan pembelian tidak ditemukan')
          return false
        }

        if (po.status === 'fully_received') {
          setError(
            `PO ${po.po_number} tidak dapat dibatalkan karena sudah diterima sepenuhnya`
          )
          return false
        }

        if (po.status === 'cancelled') {
          setError(`PO ${po.po_number} sudah dibatalkan sebelumnya`)
          return false
        }

        const { error: cancelError } = await supabase
          .from('purchase_orders')
          .update({
            status: 'cancelled',
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)

        if (cancelError) {
          console.error(
            '[usePurchases] cancelPurchaseOrder – update:',
            cancelError.message
          )
          setError(cancelError.message)
          return false
        }

        // Optimistic local update
        setPurchaseOrders((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  status: 'cancelled' as NonNullable<POStatus>,
                  updated_at: new Date().toISOString(),
                }
              : p
          )
        )

        return true
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal membatalkan pesanan pembelian'
        console.error('[usePurchases] cancelPurchaseOrder unexpected:', err)
        setError(msg)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // ── Update PO item received qty ────────────────────────────────────────────
  // Used when a GRN is created against a PO to update quantity_received.

  const updatePOItemReceivedQty = useCallback(
    async (
      poItemId: string,
      quantityReceived: number
    ): Promise<boolean> => {
      const supabase = createClient()
      try {
        const { error: updateError } = await supabase
          .from('purchase_order_items')
          .update({ quantity_received: quantityReceived })
          .eq('id', poItemId)

        if (updateError) {
          console.error(
            '[usePurchases] updatePOItemReceivedQty:',
            updateError.message
          )
          return false
        }

        return true
      } catch (err) {
        console.error(
          '[usePurchases] updatePOItemReceivedQty unexpected:',
          err
        )
        return false
      }
    },
    []
  )

  // ── Get POs by supplier ────────────────────────────────────────────────────

  const getPOsBySupplier = useCallback(
    async (supplierId: string): Promise<PurchaseOrder[]> => {
      const supabase = createClient()
      try {
        const { data, error: fetchError } = await supabase
          .from('purchase_orders')
          .select('*')
          .eq('supplier_id', supplierId)
          .order('order_date', { ascending: false })

        if (fetchError) {
          console.error('[usePurchases] getPOsBySupplier:', fetchError.message)
          return []
        }

        return data ?? []
      } catch (err) {
        console.error('[usePurchases] getPOsBySupplier unexpected:', err)
        return []
      }
    },
    []
  )

  // ── Get open POs (not cancelled / not fully received) ─────────────────────

  const getOpenPOs = useCallback(async (): Promise<PurchaseOrder[]> => {
    const supabase = createClient()
    try {
      const { data, error: fetchError } = await supabase
        .from('purchase_orders')
        .select('*')
        .not('status', 'in', '("cancelled","fully_received")')
        .order('order_date', { ascending: false })

      if (fetchError) {
        console.error('[usePurchases] getOpenPOs:', fetchError.message)
        return []
      }

      return data ?? []
    } catch (err) {
      console.error('[usePurchases] getOpenPOs unexpected:', err)
      return []
    }
  }, [])

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchPurchaseOrders()
  }, [fetchPurchaseOrders])

  // ── Computed ───────────────────────────────────────────────────────────────

  const draftPOs = purchaseOrders.filter((po) => po.status === 'draft')
  const submittedPOs = purchaseOrders.filter((po) => po.status === 'submitted')
  const partialPOs = purchaseOrders.filter((po) => po.status === 'partial_received')

  return {
    purchaseOrders,
    draftPOs,
    submittedPOs,
    partialPOs,
    totalCount,
    isLoading,
    error,
    fetchPurchaseOrders,
    getPurchaseOrder,
    createPurchaseOrder,
    updatePurchaseOrderDraft,
    cancelPurchaseOrder,
    updatePOStatus,
    updatePOItemReceivedQty,
    getPOsBySupplier,
    getOpenPOs,
  }
}
