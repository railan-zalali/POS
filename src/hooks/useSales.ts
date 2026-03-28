"use client";

import { useState, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables, TablesInsert, ReportFilters } from "@/types/app";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SaleTransaction = Tables<"sales_transactions">;
export type SaleItem = Tables<"sales_transaction_items">;
export type SalePaymentDetail = Tables<"sale_payment_details">;
export type SaleItemBatch = Tables<"sales_item_batches">;

export interface SaleTransactionWithDetails extends SaleTransaction {
  sales_transaction_items: Array<
    SaleItem & {
      sales_item_batches: SaleItemBatch[];
    }
  >;
  sale_payment_details: SalePaymentDetail[];
}

export interface CreateSaleItemPayload {
  productId: string;
  productName: string;
  productCode?: string;
  unitId: string;
  unitName: string;
  quantity: number;
  baseQuantity?: number;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  purchasePrice: number;
  subtotal: number;
  batchAllocations: Array<{
    batchId: string;
    quantityTaken: number;
  }>;
}

export interface SplitPaymentItem {
  method: "cash" | "transfer" | "credit";
  amount: number;
  reference?: string;
  proofUrl?: string;
}

export interface CreateSalePayload {
  customerId?: string;
  customerName?: string;
  items: CreateSaleItemPayload[];
  subtotal: number;
  discountTotal: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethod: "cash" | "transfer" | "credit" | "split";
  amountPaid?: number;
  changeAmount?: number;
  paymentReference?: string;
  paymentProofUrl?: string;
  dpAmount?: number;
  creditAmount?: number;
  splitPayments?: SplitPaymentItem[];
  cashierId: string;
  notes?: string;
}

export interface SalesFilters extends ReportFilters {
  page?: number;
  pageSize?: number;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSales() {
  const [sales, setSales] = useState<SaleTransaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchSales = useCallback(
    async (filters?: SalesFilters): Promise<void> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        const page = filters?.page ?? 1;
        const pageSize = filters?.pageSize ?? 20;
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        let query = supabase
          .from("sales_transactions")
          .select("*", { count: "exact" })
          .order("transaction_date", { ascending: false })
          .order("created_at", { ascending: false })
          .range(from, to);

        if (filters?.dateRange?.from) {
          query = query.gte(
            "transaction_date",
            filters.dateRange.from.toISOString().split("T")[0],
          );
        }
        if (filters?.dateRange?.to) {
          query = query.lte(
            "transaction_date",
            filters.dateRange.to.toISOString().split("T")[0],
          );
        }
        if (filters?.customerId) {
          query = query.eq("customer_id", filters.customerId);
        }
        if (filters?.cashierId) {
          query = query.eq("cashier_id", filters.cashierId);
        }
        if (filters?.paymentMethod) {
          query = query.eq(
            "payment_method",
            filters.paymentMethod as SaleTransaction["payment_method"],
          );
        }
        if (filters?.status) {
          query = query.eq(
            "status",
            filters.status as unknown as NonNullable<SaleTransaction["status"]>,
          );
        }

        const { data, error: fetchError, count } = await query;

        if (fetchError) {
          console.error("[useSales] fetchSales:", fetchError.message);
          setError(fetchError.message);
          return;
        }

        setSales(data ?? []);
        setTotalCount(count ?? 0);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat data penjualan";
        console.error("[useSales] fetchSales unexpected:", err);
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ── Get single sale with full detail ──────────────────────────────────────

  const getSale = useCallback(
    async (id: string): Promise<SaleTransactionWithDetails | null> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("sales_transactions")
          .select(
            `
            *,
            sales_transaction_items (
              *,
              sales_item_batches (*)
            ),
            sale_payment_details (*)
          `,
          )
          .eq("id", id)
          .single();

        if (fetchError) {
          console.error("[useSales] getSale:", fetchError.message);
          return null;
        }

        return data as unknown as SaleTransactionWithDetails;
      } catch (err) {
        console.error("[useSales] getSale unexpected:", err);
        return null;
      }
    },
    [],
  );

  // ── Create sale ────────────────────────────────────────────────────────────
  // Sequence:
  //   1. Generate invoice number via DB function
  //   2. Insert sales_transactions
  //   3. Insert sales_transaction_items (one per item)
  //   4. Insert sales_item_batches + deduct product_batches.remaining_qty +
  //      update batch status + log stock_movements
  //   5. Update products.current_stock
  //   6. If credit: increment customer outstanding_balance
  //   7. If split: insert sale_payment_details rows

  const createSale = useCallback(
    async (
      payload: CreateSalePayload,
    ): Promise<{ id: string; invoiceNumber: string } | null> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        // Prefer atomic RPC when available; fall back to client-side writes for older schemas.
        const atomicPayload = {
          p_customer_id: payload.customerId ?? null,
          p_customer_name: payload.customerName ?? null,
          p_items: payload.items.map((item) => ({
            product_id: item.productId,
            product_name: item.productName,
            product_code: item.productCode ?? null,
            unit_id: item.unitId,
            unit_name: item.unitName,
            quantity: item.quantity,
            base_quantity: item.baseQuantity ?? null,
            unit_price: item.unitPrice,
            discount_percent: item.discountPercent,
            discount_amount: item.discountAmount,
            purchase_price: item.purchasePrice,
            subtotal: item.subtotal,
            batch_allocations: item.batchAllocations.map((alloc) => ({
              batch_id: alloc.batchId,
              quantity_taken: alloc.quantityTaken,
            })),
          })),
          p_subtotal: payload.subtotal,
          p_discount_amount: payload.discountTotal,
          p_tax_amount: payload.taxAmount,
          p_total_amount: payload.grandTotal,
          p_payment_method: payload.paymentMethod,
          p_amount_paid: payload.amountPaid ?? payload.grandTotal,
          p_change_amount: payload.changeAmount ?? 0,
          p_payment_reference: payload.paymentReference ?? null,
          p_payment_proof_url: payload.paymentProofUrl ?? null,
          p_dp_amount: payload.dpAmount ?? null,
          p_credit_amount:
            payload.paymentMethod === "credit"
              ? (payload.creditAmount ?? payload.grandTotal)
              : null,
          p_split_payments:
            payload.paymentMethod === "split"
              ? payload.splitPayments?.map((sp) => ({
                  payment_method: sp.method,
                  amount: sp.amount,
                  reference: sp.reference ?? null,
                  proof_url: sp.proofUrl ?? null,
                })) ?? []
              : [],
          p_cashier_id: payload.cashierId,
          p_notes: payload.notes ?? null,
        };

        const { data: atomicData, error: atomicError } = await supabase.rpc(
          "create_sale_atomic" as never,
          atomicPayload as never,
        );

        if (!atomicError && atomicData) {
          const result = Array.isArray(atomicData) ? atomicData[0] : atomicData;
          await fetchSales();
          return {
            id: (result as { id: string; invoice_number: string }).id,
            invoiceNumber: (result as { id: string; invoice_number: string })
              .invoice_number,
          };
        }

        if (atomicError) {
          console.warn(
            "[useSales] createSale atomic RPC unavailable, falling back:",
            atomicError.message,
          );
        }


        const { data: invoiceNumber, error: invoiceError } = await supabase.rpc(
          "get_next_invoice_number",
          { p_prefix: "INV", p_length: 6 },
        );

        if (invoiceError || !invoiceNumber) {
          console.error(
            "[useSales] createSale – invoice gen:",
            invoiceError?.message,
          );
          setError("Gagal membuat nomor invoice");
          return null;
        }

        // ── 2. Insert header ────────────────────────────────────────────────
        const transactionInsert: TablesInsert<"sales_transactions"> = {
          invoice_number: invoiceNumber as string,
          transaction_date: new Date().toISOString().split("T")[0],
          cashier_id: payload.cashierId,
          customer_id: payload.customerId ?? null,
          customer_name: payload.customerName ?? null,
          subtotal: payload.subtotal,
          discount_amount: payload.discountTotal,
          tax_amount: payload.taxAmount,
          total_amount: payload.grandTotal,
          payment_method:
            payload.paymentMethod as SaleTransaction["payment_method"],
          amount_paid: payload.amountPaid ?? payload.grandTotal,
          change_amount: payload.changeAmount ?? 0,
          payment_reference: payload.paymentReference ?? null,
          payment_proof_url: payload.paymentProofUrl ?? null,
          dp_amount: payload.dpAmount ?? null,
          credit_amount:
            payload.paymentMethod === "credit"
              ? (payload.creditAmount ?? payload.grandTotal)
              : null,
          status: "completed",
          notes: payload.notes ?? null,
        };

        const { data: txData, error: txError } = await supabase
          .from("sales_transactions")
          .insert(transactionInsert)
          .select("id")
          .single();

        if (txError || !txData) {
          console.error(
            "[useSales] createSale – insert transaction:",
            txError?.message,
          );
          setError(txError?.message ?? "Gagal menyimpan transaksi");
          return null;
        }

        const transactionId = txData.id;

        // ── 3. Insert items ─────────────────────────────────────────────────
        for (const item of payload.items) {
          const itemInsert: TablesInsert<"sales_transaction_items"> = {
            transaction_id: transactionId,
            product_id: item.productId,
            product_name: item.productName,
            product_code: item.productCode ?? null,
            unit_id: item.unitId,
            unit_name: item.unitName,
            quantity: item.quantity,
            unit_price: item.unitPrice,
            discount_percent: item.discountPercent,
            discount_amount: item.discountAmount,
            purchase_price: item.purchasePrice,
            subtotal: item.subtotal,
          };

          const { data: itemData, error: itemError } = await supabase
            .from("sales_transaction_items")
            .insert(itemInsert)
            .select("id")
            .single();

          if (itemError || !itemData) {
            console.error(
              "[useSales] createSale – insert item:",
              itemError?.message,
            );
            // Continue – don't abort the whole sale for one item write failure
            // In production you'd want a DB transaction / RPC here
            continue;
          }

          const saleItemId = itemData.id;

          // ── 4. Batch allocations ──────────────────────────────────────────
          // Track total qty deducted per product for stock update in step 5
          for (const alloc of item.batchAllocations) {
            // 4a. Record the batch link
            const { error: allocError } = await supabase
              .from("sales_item_batches")
              .insert({
                sale_item_id: saleItemId,
                batch_id: alloc.batchId,
                quantity_taken: alloc.quantityTaken,
              });

            if (allocError) {
              console.error(
                "[useSales] createSale – insert sales_item_batches:",
                allocError.message,
              );
            }

            // 4b. Deduct from product_batches
            const { data: batchData, error: batchFetchError } = await supabase
              .from("product_batches")
              .select("remaining_qty")
              .eq("id", alloc.batchId)
              .single();

            if (batchFetchError || !batchData) {
              console.error(
                "[useSales] createSale – fetch batch:",
                batchFetchError?.message,
              );
              continue;
            }

            const newRemaining = batchData.remaining_qty - alloc.quantityTaken;
            const newStatus = newRemaining <= 0 ? "exhausted" : "active";

            const { error: batchUpdateError } = await supabase
              .from("product_batches")
              .update({
                remaining_qty: Math.max(0, newRemaining),
                status: newStatus,
                updated_at: new Date().toISOString(),
              })
              .eq("id", alloc.batchId);

            if (batchUpdateError) {
              console.error(
                "[useSales] createSale – update batch:",
                batchUpdateError.message,
              );
            }

            // 4c. Log stock movement
            const { error: movementError } = await supabase
              .from("stock_movements")
              .insert({
                product_id: item.productId,
                product_name: item.productName,
                unit_id: item.unitId,
                movement_type: "sale_out",
                quantity: alloc.quantityTaken,
                batch_id: alloc.batchId,
                reference_type: "sale",
                reference_id: transactionId,
                reference_number: invoiceNumber as string,
                notes: `Penjualan: ${invoiceNumber}`,
                created_by: payload.cashierId,
              });

            if (movementError) {
              console.error(
                "[useSales] createSale – log movement:",
                movementError.message,
              );
            }
          }
        }

        // ── 5. Update products.current_stock ──────────────────────────────
        // Aggregate deduction per product
        const stockDeductions: Record<string, number> = {};
        for (const item of payload.items) {
          stockDeductions[item.productId] =
            (stockDeductions[item.productId] ?? 0) +
            (item.baseQuantity ?? item.quantity);
        }

        for (const [productId, deduction] of Object.entries(stockDeductions)) {
          const { data: prodData, error: prodFetchError } = await supabase
            .from("products")
            .select("current_stock")
            .eq("id", productId)
            .single();

          if (prodFetchError || !prodData) {
            console.error(
              "[useSales] createSale – fetch product stock:",
              prodFetchError?.message,
            );
            continue;
          }

          const newStock = Math.max(
            0,
            (prodData.current_stock ?? 0) - deduction,
          );

          const { error: prodUpdateError } = await supabase
            .from("products")
            .update({
              current_stock: newStock,
              updated_at: new Date().toISOString(),
            })
            .eq("id", productId);

          if (prodUpdateError) {
            console.error(
              "[useSales] createSale – update product stock:",
              prodUpdateError.message,
            );
          }
        }

        // ── 6. Credit: update customer outstanding balance ─────────────────
        if (payload.paymentMethod === "credit" && payload.customerId) {
          const creditAmt = payload.creditAmount ?? payload.grandTotal;

          const { data: custData, error: custFetchError } = await supabase
            .from("customers")
            .select("outstanding_balance")
            .eq("id", payload.customerId)
            .single();

          if (!custFetchError && custData) {
            const newBalance = (custData.outstanding_balance ?? 0) + creditAmt;

            await supabase
              .from("customers")
              .update({
                outstanding_balance: newBalance,
                updated_at: new Date().toISOString(),
              })
              .eq("id", payload.customerId);
          }
        }

        // ── 7. Split payments: insert payment detail rows ──────────────────
        if (
          payload.paymentMethod === "split" &&
          payload.splitPayments?.length
        ) {
          const paymentRows = payload.splitPayments.map((sp) => ({
            transaction_id: transactionId,
            payment_method: sp.method as SalePaymentDetail["payment_method"],
            amount: sp.amount,
            reference: sp.reference ?? null,
            proof_url: sp.proofUrl ?? null,
          }));

          const { error: splitError } = await supabase
            .from("sale_payment_details")
            .insert(paymentRows);

          if (splitError) {
            console.error(
              "[useSales] createSale – insert split payments:",
              splitError.message,
            );
          }
        }

        // Refresh list
        await fetchSales();

        return { id: transactionId, invoiceNumber: invoiceNumber as string };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal membuat transaksi penjualan";
        console.error("[useSales] createSale unexpected:", err);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchSales],
  );

  // ── Cancel sale ────────────────────────────────────────────────────────────
  // Reverses all stock movements and updates statuses.

  const cancelSale = useCallback(
    async (id: string, reason: string): Promise<boolean> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        // Fetch the full transaction with items + batch allocations
        const sale = await getSale(id);

        if (!sale) {
          setError("Transaksi tidak ditemukan");
          return false;
        }

        if (sale.status === "cancelled") {
          setError("Transaksi sudah dibatalkan sebelumnya");
          return false;
        }

        // ── Restore stock for each item ─────────────────────────────────────
        for (const item of sale.sales_transaction_items) {
          // Restore per batch allocation
          for (const alloc of item.sales_item_batches) {
            // Restore batch remaining_qty
            const { data: batchData, error: batchFetchError } = await supabase
              .from("product_batches")
              .select("remaining_qty, initial_qty")
              .eq("id", alloc.batch_id)
              .single();

            if (!batchFetchError && batchData) {
              const restoredQty =
                (batchData.remaining_qty ?? 0) + alloc.quantity_taken;
              const newStatus =
                restoredQty >= batchData.initial_qty ? "active" : "active";

              await supabase
                .from("product_batches")
                .update({
                  remaining_qty: restoredQty,
                  status: newStatus,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", alloc.batch_id);
            }

            // Log return movement
            await supabase.from("stock_movements").insert({
              product_id: item.product_id,
              product_name: item.product_name,
              unit_id: item.unit_id,
              movement_type: "return_in",
              quantity: alloc.quantity_taken,
              batch_id: alloc.batch_id,
              reference_type: "sale_cancel",
              reference_id: id,
              reference_number: sale.invoice_number,
              notes: `Pembatalan: ${sale.invoice_number}. Alasan: ${reason}`,
              created_by: sale.cashier_id,
            });
          }

          // Update product current_stock
          const restoredQuantity = item.sales_item_batches.reduce(
            (sum, alloc) => sum + (alloc.quantity_taken ?? 0),
            0,
          );
          const { data: prodData, error: prodFetchError } = await supabase
            .from("products")
            .select("current_stock")
            .eq("id", item.product_id)
            .single();

          if (!prodFetchError && prodData) {
            const restoredStock =
              (prodData.current_stock ?? 0) + restoredQuantity;

            await supabase
              .from("products")
              .update({
                current_stock: restoredStock,
                updated_at: new Date().toISOString(),
              })
              .eq("id", item.product_id);
          }
        }

        // ── Reverse credit balance if applicable ───────────────────────────
        if (
          sale.payment_method === "credit" &&
          sale.customer_id &&
          sale.credit_amount
        ) {
          const { data: custData } = await supabase
            .from("customers")
            .select("outstanding_balance")
            .eq("id", sale.customer_id)
            .single();

          if (custData) {
            const newBalance = Math.max(
              0,
              (custData.outstanding_balance ?? 0) - sale.credit_amount,
            );

            await supabase
              .from("customers")
              .update({
                outstanding_balance: newBalance,
                updated_at: new Date().toISOString(),
              })
              .eq("id", sale.customer_id);
          }
        }

        // ── Mark transaction as cancelled ──────────────────────────────────
        const { error: cancelError } = await supabase
          .from("sales_transactions")
          .update({
            status: "cancelled",
            notes: sale.notes
              ? `${sale.notes} | Dibatalkan: ${reason}`
              : `Dibatalkan: ${reason}`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);

        if (cancelError) {
          console.error(
            "[useSales] cancelSale – update status:",
            cancelError.message,
          );
          setError(cancelError.message);
          return false;
        }

        // Refresh local list
        setSales((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status: "cancelled" } : s)),
        );

        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal membatalkan transaksi";
        console.error("[useSales] cancelSale unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [getSale],
  );

  // ── Get daily summary ──────────────────────────────────────────────────────

  const getDailySummary = useCallback(
    async (
      date: string,
    ): Promise<{
      totalSales: number;
      totalTransactions: number;
      totalDiscount: number;
      byPaymentMethod: Record<string, number>;
    }> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("sales_transactions")
          .select("total_amount, discount_amount, payment_method, status")
          .eq("transaction_date", date)
          .neq("status", "cancelled");

        if (fetchError) {
          console.error("[useSales] getDailySummary:", fetchError.message);
          return {
            totalSales: 0,
            totalTransactions: 0,
            totalDiscount: 0,
            byPaymentMethod: {},
          };
        }

        const rows = data ?? [];
        const totalSales = rows.reduce((s, r) => s + (r.total_amount ?? 0), 0);
        const totalDiscount = rows.reduce(
          (s, r) => s + (r.discount_amount ?? 0),
          0,
        );
        const byPaymentMethod: Record<string, number> = {};

        for (const row of rows) {
          const method = row.payment_method ?? "unknown";
          byPaymentMethod[method] =
            (byPaymentMethod[method] ?? 0) + (row.total_amount ?? 0);
        }

        return {
          totalSales,
          totalTransactions: rows.length,
          totalDiscount,
          byPaymentMethod,
        };
      } catch (err) {
        console.error("[useSales] getDailySummary unexpected:", err);
        return {
          totalSales: 0,
          totalTransactions: 0,
          totalDiscount: 0,
          byPaymentMethod: {},
        };
      }
    },
    [],
  );

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  // ── Computed ───────────────────────────────────────────────────────────────

  const completedSales = sales.filter((s) => s.status === "completed");
  const cancelledSales = sales.filter((s) => s.status === "cancelled");

  return {
    sales,
    completedSales,
    cancelledSales,
    totalCount,
    isLoading,
    error,
    fetchSales,
    getSale,
    createSale,
    cancelSale,
    getDailySummary,
  };
}
