"use client";

import { useState, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/app";

// ─── Types ────────────────────────────────────────────────────────────────────

export type StockMovement = Tables<"stock_movements">;
export type ProductBatch = Tables<"product_batches">;

export type StockMovementType = NonNullable<StockMovement["movement_type"]>;

export interface MovementFilters {
  productId?: string;
  movementType?: StockMovementType;
  dateRange?: {
    from: Date;
    to: Date;
  };
  referenceType?: string;
  createdBy?: string;
  page?: number;
  pageSize?: number;
}

export interface StockMovementWithProduct extends StockMovement {
  products?: {
    code: string;
    name: string;
    current_stock: number | null;
  } | null;
  units?: {
    name: string;
    symbol: string;
  } | null;
  product_batches?: {
    batch_number: string;
    expire_date: string | null;
  } | null;
}

export interface ProductBatchWithUnit extends ProductBatch {
  units?: {
    name: string;
    symbol: string;
  } | null;
}

export interface StockSummary {
  productId: string;
  productName: string;
  totalIn: number;
  totalOut: number;
  netMovement: number;
  movementCount: number;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useStockMovements() {
  const [movements, setMovements] = useState<StockMovementWithProduct[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchMovements = useCallback(
    async (filters?: MovementFilters): Promise<void> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        const page = filters?.page ?? 1;
        const pageSize = filters?.pageSize ?? 50;
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        let query = supabase
          .from("stock_movements")
          .select(
            `
            *,
            product_batches (
              batch_number,
              expire_date
            )
          `,
            { count: "exact" },
          )
          .order("created_at", { ascending: false })
          .range(from, to);

        if (filters?.productId) {
          query = query.eq("product_id", filters.productId);
        }

        if (filters?.movementType) {
          query = query.eq("movement_type", filters.movementType);
        }

        if (filters?.referenceType) {
          query = query.eq("reference_type", filters.referenceType);
        }

        if (filters?.createdBy) {
          query = query.eq("created_by", filters.createdBy);
        }

        if (filters?.dateRange?.from) {
          query = query.gte("created_at", filters.dateRange.from.toISOString());
        }

        if (filters?.dateRange?.to) {
          // Include the full end day
          const endOfDay = new Date(filters.dateRange.to);
          endOfDay.setHours(23, 59, 59, 999);
          query = query.lte("created_at", endOfDay.toISOString());
        }

        const { data, error: fetchError, count } = await query;

        if (fetchError) {
          console.error(
            "[useStockMovements] fetchMovements:",
            fetchError.message,
          );
          setError(fetchError.message);
          return;
        }

        setMovements((data ?? []) as StockMovementWithProduct[]);
        setTotalCount(count ?? 0);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat riwayat pergerakan stok";
        console.error("[useStockMovements] fetchMovements unexpected:", err);
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ── Get movements for a specific product ──────────────────────────────────

  const getProductMovements = useCallback(
    async (productId: string): Promise<StockMovementWithProduct[]> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("stock_movements")
          .select(
            `
            *,
            product_batches (
              batch_number,
              expire_date
            )
          `,
          )
          .eq("product_id", productId)
          .order("created_at", { ascending: false });

        if (fetchError) {
          console.error(
            "[useStockMovements] getProductMovements:",
            fetchError.message,
          );
          return [];
        }

        return (data ?? []) as StockMovementWithProduct[];
      } catch (err) {
        console.error(
          "[useStockMovements] getProductMovements unexpected:",
          err,
        );
        return [];
      }
    },
    [],
  );

  // ── Get product batches (for FIFO/FEFO trace) ─────────────────────────────

  const getProductBatches = useCallback(
    async (productId: string): Promise<ProductBatchWithUnit[]> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("product_batches")
          .select(
            `
            *,
            units (
              name,
              symbol
            )
          `,
          )
          .eq("product_id", productId)
          .order("received_date", { ascending: true })
          .order("expire_date", { ascending: true, nullsFirst: false });

        if (fetchError) {
          console.error(
            "[useStockMovements] getProductBatches:",
            fetchError.message,
          );
          return [];
        }

        return (data ?? []) as ProductBatchWithUnit[];
      } catch (err) {
        console.error("[useStockMovements] getProductBatches unexpected:", err);
        return [];
      }
    },
    [],
  );

  // ── Get active batches only ────────────────────────────────────────────────

  const getActiveBatches = useCallback(
    async (productId: string): Promise<ProductBatchWithUnit[]> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("product_batches")
          .select(
            `
            *,
            units (
              name,
              symbol
            )
          `,
          )
          .eq("product_id", productId)
          .eq("status", "active")
          .gt("remaining_qty", 0)
          .order("received_date", { ascending: true });

        if (fetchError) {
          console.error(
            "[useStockMovements] getActiveBatches:",
            fetchError.message,
          );
          return [];
        }

        return (data ?? []) as ProductBatchWithUnit[];
      } catch (err) {
        console.error("[useStockMovements] getActiveBatches unexpected:", err);
        return [];
      }
    },
    [],
  );

  // ── Get movements by reference ─────────────────────────────────────────────
  // e.g. all movements for a specific GRN or sale transaction

  const getMovementsByReference = useCallback(
    async (
      referenceType: string,
      referenceId: string,
    ): Promise<StockMovement[]> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("stock_movements")
          .select("*")
          .eq("reference_type", referenceType)
          .eq("reference_id", referenceId)
          .order("created_at", { ascending: true });

        if (fetchError) {
          console.error(
            "[useStockMovements] getMovementsByReference:",
            fetchError.message,
          );
          return [];
        }

        return data ?? [];
      } catch (err) {
        console.error(
          "[useStockMovements] getMovementsByReference unexpected:",
          err,
        );
        return [];
      }
    },
    [],
  );

  // ── Get stock summary per product for a date range ────────────────────────

  const getStockSummary = useCallback(
    async (
      productId: string,
      dateRange?: { from: Date; to: Date },
    ): Promise<StockSummary | null> => {
      const supabase = createClient();
      try {
        let query = supabase
          .from("stock_movements")
          .select("movement_type, quantity, product_name")
          .eq("product_id", productId);

        if (dateRange?.from) {
          query = query.gte("created_at", dateRange.from.toISOString());
        }

        if (dateRange?.to) {
          const endOfDay = new Date(dateRange.to);
          endOfDay.setHours(23, 59, 59, 999);
          query = query.lte("created_at", endOfDay.toISOString());
        }

        const { data, error: fetchError } = await query;

        if (fetchError) {
          console.error(
            "[useStockMovements] getStockSummary:",
            fetchError.message,
          );
          return null;
        }

        const rows = data ?? [];

        const inTypes: StockMovementType[] = [
          "purchase_in",
          "adjustment_in",
          "return_in",
        ];
        const outTypes: StockMovementType[] = [
          "sale_out",
          "adjustment_out",
          "return_out",
        ];

        const totalIn = rows
          .filter((r) => inTypes.includes(r.movement_type as StockMovementType))
          .reduce((sum, r) => sum + (r.quantity ?? 0), 0);

        const totalOut = rows
          .filter((r) =>
            outTypes.includes(r.movement_type as StockMovementType),
          )
          .reduce((sum, r) => sum + (r.quantity ?? 0), 0);

        const productName = rows[0]?.product_name ?? productId;

        return {
          productId,
          productName,
          totalIn,
          totalOut,
          netMovement: totalIn - totalOut,
          movementCount: rows.length,
        };
      } catch (err) {
        console.error("[useStockMovements] getStockSummary unexpected:", err);
        return null;
      }
    },
    [],
  );

  // ── Log a manual stock movement ────────────────────────────────────────────
  // For adjustments, corrections, etc.

  const logMovement = useCallback(
    async (movement: {
      productId: string;
      productName: string;
      unitId: string;
      movementType: StockMovementType;
      quantity: number;
      stockBefore: number;
      stockAfter: number;
      batchId?: string;
      referenceType?: string;
      referenceId?: string;
      referenceNumber?: string;
      notes?: string;
      createdBy: string;
    }): Promise<boolean> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        const { error: insertError } = await supabase
          .from("stock_movements")
          .insert({
            product_id: movement.productId,
            product_name: movement.productName,
            unit_id: movement.unitId,
            movement_type: movement.movementType,
            quantity: movement.quantity,
            stock_before: movement.stockBefore,
            stock_after: movement.stockAfter,
            batch_id: movement.batchId ?? null,
            reference_type: movement.referenceType ?? null,
            reference_id: movement.referenceId ?? null,
            reference_number: movement.referenceNumber ?? null,
            notes: movement.notes ?? null,
            created_by: movement.createdBy,
          });

        if (insertError) {
          console.error(
            "[useStockMovements] logMovement:",
            insertError.message,
          );
          setError(insertError.message);
          return false;
        }

        // Refresh the movements list
        await fetchMovements();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal mencatat pergerakan stok";
        console.error("[useStockMovements] logMovement unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchMovements],
  );

  // ── Batch update status (exhausted / expired) ─────────────────────────────
  // Marks batches as exhausted when remaining_qty hits 0, or expired when
  // expire_date has passed. Typically called by a background task or admin.

  const syncBatchStatuses = useCallback(async (): Promise<number> => {
    const supabase = createClient();
    try {
      const today = new Date().toISOString().split("T")[0];

      // Mark expired batches
      const { error: expiredError } = await supabase
        .from("product_batches")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("status", "active")
        .lt("expire_date", today)
        .not("expire_date", "is", null);

      if (expiredError) {
        console.error(
          "[useStockMovements] syncBatchStatuses – expired:",
          expiredError.message,
        );
      }

      // Mark exhausted batches (remaining_qty = 0)
      const { data: exhaustedData, error: exhaustedError } = await supabase
        .from("product_batches")
        .update({ status: "exhausted", updated_at: new Date().toISOString() })
        .eq("status", "active")
        .eq("remaining_qty", 0)
        .select("id");

      if (exhaustedError) {
        console.error(
          "[useStockMovements] syncBatchStatuses – exhausted:",
          exhaustedError.message,
        );
      }

      return exhaustedData?.length ?? 0;
    } catch (err) {
      console.error("[useStockMovements] syncBatchStatuses unexpected:", err);
      return 0;
    }
  }, []);

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  // ── Computed ───────────────────────────────────────────────────────────────

  const inboundMovements = movements.filter((m) =>
    ["purchase_in", "adjustment_in", "return_in"].includes(m.movement_type),
  );

  const outboundMovements = movements.filter((m) =>
    ["sale_out", "adjustment_out", "return_out"].includes(m.movement_type),
  );

  return {
    movements,
    inboundMovements,
    outboundMovements,
    totalCount,
    isLoading,
    error,
    fetchMovements,
    getProductMovements,
    getProductBatches,
    getActiveBatches,
    getMovementsByReference,
    getStockSummary,
    logMovement,
    syncBatchStatuses,
  };
}
