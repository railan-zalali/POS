/**
 * FIFO/FEFO Batch Allocation Engine
 *
 * Core business logic for allocating stock from product batches
 * using either First-In-First-Out (FIFO) or First-Expired-First-Out (FEFO) method.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ProductBatch {
  id: string
  batch_number: string
  received_date: string       // ISO date string, e.g. "2024-01-15"
  expire_date: string | null  // ISO date string or null (no expiry)
  purchase_price: number
  remaining_qty: number
  status: 'active' | 'exhausted' | 'expired'
}

export interface BatchAllocation {
  batchId: string
  batchNumber: string
  quantityTaken: number
  purchasePrice: number
  expireDate: string | null
}

export interface AllocationResult {
  /** Individual batch draw-downs */
  allocations: BatchAllocation[]
  /** Total quantity successfully allocated across all batches */
  totalAllocated: number
  /** True when totalAllocated === requiredQty */
  isFulfilled: boolean
  /** requiredQty - totalAllocated  (0 when fulfilled) */
  shortfall: number
  /**
   * Weighted-average purchase price (HPP) across all allocations.
   * Useful for COGS calculation at point of sale.
   * Returns 0 when nothing was allocated.
   */
  averagePurchasePrice: number
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Parse an ISO date string into a comparable timestamp (ms).
 * Returns Infinity for null/invalid so those entries sort to the END.
 */
function parseDateMs(dateStr: string | null): number {
  if (!dateStr) return Infinity
  const ts = Date.parse(dateStr)
  return isNaN(ts) ? Infinity : ts
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Sort batches according to the chosen stock depletion method.
 *
 * FIFO → oldest received_date first (ascending).
 * FEFO → nearest expire_date first (ascending); batches with no expiry go LAST
 *         so they are consumed after all expiring stock.
 *
 * Only `active` batches with `remaining_qty > 0` are included in the result.
 */
export function sortBatchesByMethod(
  batches: ProductBatch[],
  method: 'FIFO' | 'FEFO',
): ProductBatch[] {
  // Pre-filter: only usable batches
  const usable = batches.filter(
    (b) => b.status === 'active' && b.remaining_qty > 0,
  )

  if (method === 'FIFO') {
    return [...usable].sort(
      (a, b) => parseDateMs(a.received_date) - parseDateMs(b.received_date),
    )
  }

  // FEFO — sort by expire_date ASC; null expiry dates go to the end
  return [...usable].sort((a, b) => {
    const aMs = parseDateMs(a.expire_date)
    const bMs = parseDateMs(b.expire_date)

    // Both have no expiry → maintain relative received_date order (FIFO fallback)
    if (aMs === Infinity && bMs === Infinity) {
      return parseDateMs(a.received_date) - parseDateMs(b.received_date)
    }

    return aMs - bMs
  })
}

/**
 * Calculate the weighted-average purchase price from a set of allocations.
 *
 * Formula:  Σ(qty × price) / Σ(qty)
 *
 * Returns 0 when the allocations array is empty or total quantity is 0.
 */
export function calculateWeightedAvgPrice(allocations: BatchAllocation[]): number {
  const totalQty = allocations.reduce((sum, a) => sum + a.quantityTaken, 0)
  if (totalQty === 0) return 0

  const totalCost = allocations.reduce(
    (sum, a) => sum + a.quantityTaken * a.purchasePrice,
    0,
  )

  return totalCost / totalQty
}

/**
 * Allocate stock from available batches for a requested quantity.
 *
 * The function draws from batches in the order determined by `method`:
 *   - FIFO: oldest received first
 *   - FEFO: nearest expiry first (no-expiry batches are used last)
 *
 * Partial allocation is supported — if total available stock is less than
 * `requiredQty`, the result will have `isFulfilled === false` and a non-zero
 * `shortfall`.
 *
 * @param batches     Full list of batches for the product (any status/qty).
 * @param requiredQty Quantity to allocate (must be > 0).
 * @param method      'FIFO' or 'FEFO'.
 * @returns           AllocationResult describing how batches were drawn down.
 */
export function allocateBatches(
  batches: ProductBatch[],
  requiredQty: number,
  method: 'FIFO' | 'FEFO',
): AllocationResult {
  if (requiredQty <= 0) {
    return {
      allocations: [],
      totalAllocated: 0,
      isFulfilled: true,
      shortfall: 0,
      averagePurchasePrice: 0,
    }
  }

  const sorted = sortBatchesByMethod(batches, method)
  const allocations: BatchAllocation[] = []
  let remaining = requiredQty

  for (const batch of sorted) {
    if (remaining <= 0) break

    // Take as much as available from this batch (but no more than needed)
    const take = Math.min(batch.remaining_qty, remaining)

    if (take > 0) {
      allocations.push({
        batchId: batch.id,
        batchNumber: batch.batch_number,
        quantityTaken: take,
        purchasePrice: batch.purchase_price,
        expireDate: batch.expire_date,
      })
      remaining -= take
    }
  }

  const totalAllocated = requiredQty - remaining
  const shortfall = Math.max(0, remaining)

  return {
    allocations,
    totalAllocated,
    isFulfilled: shortfall === 0,
    shortfall,
    averagePurchasePrice: calculateWeightedAvgPrice(allocations),
  }
}

// ---------------------------------------------------------------------------
// Convenience helpers (used by UI / server actions)
// ---------------------------------------------------------------------------

/**
 * Check whether total available (active, non-zero) stock across all batches
 * can satisfy `requiredQty`.
 */
export function hasSufficientStock(
  batches: ProductBatch[],
  requiredQty: number,
): boolean {
  const available = batches
    .filter((b) => b.status === 'active' && b.remaining_qty > 0)
    .reduce((sum, b) => sum + b.remaining_qty, 0)

  return available >= requiredQty
}

/**
 * Return the total available quantity across all active batches.
 */
export function getTotalAvailableQty(batches: ProductBatch[]): number {
  return batches
    .filter((b) => b.status === 'active' && b.remaining_qty > 0)
    .reduce((sum, b) => sum + b.remaining_qty, 0)
}

/**
 * Return batches that will expire within `daysThreshold` days from now.
 * Useful for expiry alerts on the dashboard.
 */
export function getExpiringBatches(
  batches: ProductBatch[],
  daysThreshold = 30,
): ProductBatch[] {
  const now = Date.now()
  const thresholdMs = daysThreshold * 24 * 60 * 60 * 1000

  return batches.filter((b) => {
    if (!b.expire_date || b.status !== 'active' || b.remaining_qty <= 0) {
      return false
    }
    const expiryMs = parseDateMs(b.expire_date)
    const msUntilExpiry = expiryMs - now
    return msUntilExpiry >= 0 && msUntilExpiry <= thresholdMs
  })
}

/**
 * Simulate the updated remaining_qty for each batch after an allocation.
 * Does NOT mutate the original array. Useful for optimistic UI updates.
 *
 * @param originalBatches  The current batch state.
 * @param allocations      Result of `allocateBatches(...)`.
 * @returns                New array with adjusted `remaining_qty` and `status`.
 */
export function applyAllocationsToLocalBatches(
  originalBatches: ProductBatch[],
  allocations: BatchAllocation[],
): ProductBatch[] {
  const allocationMap = new Map(
    allocations.map((a) => [a.batchId, a.quantityTaken]),
  )

  return originalBatches.map((batch) => {
    const taken = allocationMap.get(batch.id) ?? 0
    if (taken === 0) return batch

    const newQty = batch.remaining_qty - taken
    return {
      ...batch,
      remaining_qty: Math.max(0, newQty),
      status: newQty <= 0 ? 'exhausted' : batch.status,
    }
  })
}
