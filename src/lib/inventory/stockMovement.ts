/**
 * Stock Movement Logging Utility
 *
 * Provides helpers to record stock movement events into the `stock_movements`
 * table. Import Supabase client externally and pass it in — never instantiated
 * at module level so this module is safe to use in both server and client contexts.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * All movement types recognised by this application layer.
 * `opname_adjustment` is mapped to `adjustment_in` / `adjustment_out` before
 * being persisted, since the DB enum does not have that variant.
 */
export type AppMovementType =
  | 'purchase_in'
  | 'sale_out'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'return_in'
  | 'return_out'
  | 'opname_adjustment'

/** DB-level movement type enum — must match `stock_movement_type_enum` exactly */
type DbMovementType = Database['public']['Enums']['stock_movement_type_enum']

export interface StockMovementPayload {
  /** Required: the product being moved */
  product_id: string
  /** Optional: stored in product_name column as extra context */
  product_code?: string
  product_name?: string
  /** Optional: unit of the movement */
  unit_id?: string
  unit_name?: string
  /** Movement direction / reason */
  movement_type: AppMovementType
  /** Quantity moved — always positive; direction is encoded in movement_type */
  quantity: number
  /** Stock level before this movement */
  quantity_before: number
  /** Stock level after this movement */
  quantity_after: number
  /** 'sale' | 'purchase' | 'grn' | 'opname' | other free-form string */
  reference_type?: string
  /** UUID of the source document (sale, PO, GRN, opname session, …) */
  reference_id?: string
  /** Human-readable reference number (invoice #, PO #, …) */
  reference_number?: string
  /** Batch affected by this movement */
  batch_id?: string
  batch_number?: string
  /** Free-form notes */
  notes?: string
  /** User ID of the actor (required by DB FK) */
  created_by: string
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Map application-level movement types to the DB enum.
 * `opname_adjustment` is resolved based on the sign of the net change:
 *   - positive (qty_after > qty_before) → adjustment_in
 *   - negative (qty_after < qty_before) → adjustment_out
 *   - zero change                        → adjustment_in (no-op, safe fallback)
 */
function resolveDbMovementType(
  type: AppMovementType,
  quantityBefore: number,
  quantityAfter: number,
): DbMovementType {
  if (type !== 'opname_adjustment') {
    return type as DbMovementType
  }

  return quantityAfter >= quantityBefore ? 'adjustment_in' : 'adjustment_out'
}

/**
 * Build the notes string, optionally appending batch number and unit name
 * that the DB schema does not have dedicated columns for.
 */
function buildNotes(payload: StockMovementPayload): string | null {
  const parts: string[] = []

  if (payload.notes) {
    parts.push(payload.notes)
  }

  if (payload.batch_number) {
    parts.push(`Batch: ${payload.batch_number}`)
  }

  if (payload.unit_name) {
    parts.push(`Satuan: ${payload.unit_name}`)
  }

  if (payload.product_code) {
    parts.push(`Kode: ${payload.product_code}`)
  }

  return parts.length > 0 ? parts.join(' | ') : null
}

/**
 * Build the `product_name` string stored in the DB column.
 * Uses the provided product_name, falling back to product_code.
 */
function buildProductName(payload: StockMovementPayload): string | null {
  return payload.product_name ?? payload.product_code ?? null
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Log a single stock movement record.
 *
 * Throws an error if the insert fails — callers should handle the rejection
 * (e.g. log to monitoring, surface to the user) as appropriate.
 *
 * @example
 * ```ts
 * await logStockMovement(supabase, {
 *   product_id: 'uuid-...',
 *   product_name: 'Pupuk Urea 50kg',
 *   movement_type: 'sale_out',
 *   quantity: 5,
 *   quantity_before: 20,
 *   quantity_after: 15,
 *   reference_type: 'sale',
 *   reference_id: 'sale-uuid',
 *   reference_number: 'INV/2025/001',
 *   batch_id: 'batch-uuid',
 *   batch_number: 'BATCH-001',
 *   created_by: 'user-uuid',
 * })
 * ```
 */
export async function logStockMovement(
  supabase: SupabaseClient<Database>,
  payload: StockMovementPayload,
): Promise<void> {
  const dbMovementType = resolveDbMovementType(
    payload.movement_type,
    payload.quantity_before,
    payload.quantity_after,
  )

  const { error } = await supabase.from('stock_movements').insert({
    product_id: payload.product_id,
    product_name: buildProductName(payload),
    unit_id: payload.unit_id ?? null,
    movement_type: dbMovementType,
    quantity: payload.quantity,
    stock_before: payload.quantity_before,
    stock_after: payload.quantity_after,
    reference_type: payload.reference_type ?? null,
    reference_id: payload.reference_id ?? null,
    reference_number: payload.reference_number ?? null,
    batch_id: payload.batch_id ?? null,
    notes: buildNotes(payload),
    created_by: payload.created_by,
  })

  if (error) {
    throw new Error(
      `Gagal mencatat stock movement untuk produk ${payload.product_id}: ${error.message}`,
    )
  }
}

/**
 * Log multiple stock movement records in a single batch insert.
 *
 * All records are inserted in one network round-trip. If ANY record fails,
 * Supabase will reject the entire batch and an error will be thrown.
 *
 * Use this when recording movements for multi-item transactions (e.g. a sale
 * with 5 line items, or a GRN with multiple batches).
 *
 * @example
 * ```ts
 * await logBulkStockMovements(supabase, saleItems.map((item) => ({
 *   product_id: item.productId,
 *   movement_type: 'sale_out',
 *   quantity: item.quantity,
 *   quantity_before: item.stockBefore,
 *   quantity_after: item.stockAfter,
 *   reference_type: 'sale',
 *   reference_id: transactionId,
 *   reference_number: invoiceNumber,
 *   created_by: userId,
 * })))
 * ```
 */
export async function logBulkStockMovements(
  supabase: SupabaseClient<Database>,
  payloads: StockMovementPayload[],
): Promise<void> {
  if (payloads.length === 0) return

  const records = payloads.map((payload) => ({
    product_id: payload.product_id,
    product_name: buildProductName(payload),
    unit_id: payload.unit_id ?? null,
    movement_type: resolveDbMovementType(
      payload.movement_type,
      payload.quantity_before,
      payload.quantity_after,
    ),
    quantity: payload.quantity,
    stock_before: payload.quantity_before,
    stock_after: payload.quantity_after,
    reference_type: payload.reference_type ?? null,
    reference_id: payload.reference_id ?? null,
    reference_number: payload.reference_number ?? null,
    batch_id: payload.batch_id ?? null,
    notes: buildNotes(payload),
    created_by: payload.created_by,
  }))

  const { error } = await supabase.from('stock_movements').insert(records)

  if (error) {
    throw new Error(
      `Gagal mencatat ${payloads.length} stock movement(s): ${error.message}`,
    )
  }
}

/**
 * Log stock movements for each batch allocation from a FIFO/FEFO result.
 *
 * This is a convenience wrapper for the common pattern of recording
 * `sale_out` movements per batch after running `allocateBatches()`.
 *
 * @param supabase         Supabase client.
 * @param productId        Product UUID.
 * @param productName      Human-readable product name (for the record).
 * @param unitId           Unit UUID.
 * @param allocations      Output of `allocateBatches()`.allocations.
 * @param stockBefore      Stock level before the sale (total product level).
 * @param referenceType    e.g. 'sale', 'adjustment'.
 * @param referenceId      UUID of the source document.
 * @param referenceNumber  Human-readable reference (invoice #, etc.).
 * @param createdBy        Actor user UUID.
 * @param movementType     Defaults to 'sale_out'.
 */
export async function logBatchAllocations(
  supabase: SupabaseClient<Database>,
  options: {
    productId: string
    productName?: string
    productCode?: string
    unitId?: string
    unitName?: string
    allocations: Array<{
      batchId: string
      batchNumber: string
      quantityTaken: number
      purchasePrice: number
      expireDate: string | null
    }>
    stockBefore: number
    referenceType?: string
    referenceId?: string
    referenceNumber?: string
    createdBy: string
    movementType?: AppMovementType
  },
): Promise<void> {
  const {
    productId,
    productName,
    productCode,
    unitId,
    unitName,
    allocations,
    stockBefore,
    referenceType,
    referenceId,
    referenceNumber,
    createdBy,
    movementType = 'sale_out',
  } = options

  if (allocations.length === 0) return

  // Build payloads — track running stock level across batches
  let runningStock = stockBefore
  const payloads: StockMovementPayload[] = allocations.map((allocation) => {
    const stockAfter = runningStock - allocation.quantityTaken
    const payload: StockMovementPayload = {
      product_id: productId,
      product_name: productName,
      product_code: productCode,
      unit_id: unitId,
      unit_name: unitName,
      movement_type: movementType,
      quantity: allocation.quantityTaken,
      quantity_before: runningStock,
      quantity_after: stockAfter,
      reference_type: referenceType,
      reference_id: referenceId,
      reference_number: referenceNumber,
      batch_id: allocation.batchId,
      batch_number: allocation.batchNumber,
      created_by: createdBy,
    }
    runningStock = stockAfter
    return payload
  })

  await logBulkStockMovements(supabase, payloads)
}
