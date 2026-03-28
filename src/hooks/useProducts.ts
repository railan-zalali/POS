"use client";

import { useState, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/types/app";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProductRow = Tables<"products">;
export type ProductInsert = TablesInsert<"products">;
export type ProductUpdate = TablesUpdate<"products">;

export interface ProductWithRelations extends ProductRow {
  categories: {
    name: string;
    code: string;
    color: string | null;
  } | null;
  product_units: Array<{
    id: string;
    unit_id: string;
    conversion_factor: number;
    is_base_unit: boolean | null;
    is_selling_unit: boolean | null;
    is_purchase_unit: boolean | null;
    purchase_price: number | null;
    selling_price: number | null;
    units: {
      name: string;
      symbol: string;
    } | null;
  }>;
  product_suppliers: Array<{
    supplier_id: string;
    is_primary: boolean | null;
    purchase_price: number | null;
    suppliers: {
      name: string;
    } | null;
  }>;
}

export interface ProductFilters {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  lowStock?: boolean;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useProducts() {
  const [products, setProducts] = useState<ProductWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch list ─────────────────────────────────────────────────────────────

  const fetchProducts = useCallback(
    async (filters?: ProductFilters): Promise<void> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        let query = supabase
          .from("products")
          .select(
            `
            *,
            categories (
              name,
              code,
              color
            ),
            product_units (
              id,
              unit_id,
              conversion_factor,
              is_base_unit,
              is_selling_unit,
              is_purchase_unit,
              purchase_price,
              selling_price,
              units (
                name,
                symbol
              )
            ),
            product_suppliers (
              supplier_id,
              is_primary,
              purchase_price,
              suppliers (
                name
              )
            )
          `,
          )
          .order("name", { ascending: true });

        if (filters?.isActive !== undefined) {
          query = query.eq("is_active", filters.isActive);
        }

        if (filters?.categoryId) {
          query = query.eq("category_id", filters.categoryId);
        }

        if (filters?.search) {
          const term = `%${filters.search}%`;
          query = query.or(
            `name.ilike.${term},code.ilike.${term},barcode.ilike.${term},description.ilike.${term}`,
          );
        }

        if (filters?.lowStock) {
          // Supabase JS does not support column-to-column comparisons (current_stock <= min_stock).
          // We fetch all products that *have* a min_stock set and then filter client-side below.
          query = query.not("min_stock", "is", null);
        }

        const { data, error: fetchError } = await query;

        if (fetchError) {
          console.error("[useProducts] fetchProducts:", fetchError.message);
          setError(`Gagal memuat produk: ${fetchError.message}`);
          return;
        }

        let result = (data ?? []) as unknown as ProductWithRelations[];

        // Client-side low-stock filter (current_stock <= min_stock)
        if (filters?.lowStock) {
          result = result.filter(
            (p) =>
              p.min_stock != null &&
              p.current_stock != null &&
              p.current_stock <= p.min_stock,
          );
        }

        setProducts(result);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memuat produk";
        console.error("[useProducts] fetchProducts unexpected:", err);
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ── Get single ─────────────────────────────────────────────────────────────

  const getProduct = useCallback(
    async (id: string): Promise<ProductWithRelations | null> => {
      const supabase = createClient();
      try {
        const { data, error: fetchError } = await supabase
          .from("products")
          .select(
            `
            *,
            categories (
              name,
              code,
              color
            ),
            product_units (
              id,
              unit_id,
              conversion_factor,
              is_base_unit,
              is_selling_unit,
              is_purchase_unit,
              purchase_price,
              selling_price,
              units (
                name,
                symbol
              )
            ),
            product_suppliers (
              supplier_id,
              is_primary,
              purchase_price,
              suppliers (
                name
              )
            )
          `,
          )
          .eq("id", id)
          .single();

        if (fetchError) {
          console.error("[useProducts] getProduct:", fetchError.message);
          return null;
        }

        return data as unknown as ProductWithRelations;
      } catch (err) {
        console.error("[useProducts] getProduct unexpected:", err);
        return null;
      }
    },
    [],
  );

  // ── Create ─────────────────────────────────────────────────────────────────

  const createProduct = useCallback(
    async (data: ProductInsert): Promise<{ id: string } | null> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        // Guard: check for duplicate code
        const { data: existing, error: checkError } = await supabase
          .from("products")
          .select("id")
          .eq("code", data.code)
          .maybeSingle();

        if (checkError) {
          console.error(
            "[useProducts] createProduct check:",
            checkError.message,
          );
          setError(checkError.message);
          return null;
        }

        if (existing) {
          const msg = `Kode produk "${data.code}" sudah digunakan`;
          setError(msg);
          return null;
        }

        // Guard: check barcode uniqueness if provided
        if (data.barcode) {
          const { data: barcodeExisting, error: barcodeCheckError } =
            await supabase
              .from("products")
              .select("id")
              .eq("barcode", data.barcode)
              .maybeSingle();

          if (barcodeCheckError) {
            console.error(
              "[useProducts] createProduct barcode check:",
              barcodeCheckError.message,
            );
            setError(barcodeCheckError.message);
            return null;
          }

          if (barcodeExisting) {
            setError(
              `Barcode "${data.barcode}" sudah digunakan oleh produk lain`,
            );
            return null;
          }
        }

        const { data: inserted, error: insertError } = await supabase
          .from("products")
          .insert(data)
          .select("id")
          .single();

        if (insertError) {
          console.error(
            "[useProducts] createProduct insert:",
            insertError.message,
          );
          setError(insertError.message);
          return null;
        }

        await fetchProducts();
        return { id: inserted.id };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat membuat produk";
        console.error("[useProducts] createProduct unexpected:", err);
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchProducts],
  );

  // ── Update ─────────────────────────────────────────────────────────────────

  const updateProduct = useCallback(
    async (id: string, data: ProductUpdate): Promise<boolean> => {
      const supabase = createClient();
      setIsLoading(true);
      setError(null);

      try {
        // Guard: check for duplicate code (excluding self)
        if (data.code) {
          const { data: existing, error: checkError } = await supabase
            .from("products")
            .select("id")
            .eq("code", data.code)
            .neq("id", id)
            .maybeSingle();

          if (checkError) {
            console.error(
              "[useProducts] updateProduct check:",
              checkError.message,
            );
            setError(checkError.message);
            return false;
          }

          if (existing) {
            setError(
              `Kode produk "${data.code}" sudah digunakan oleh produk lain`,
            );
            return false;
          }
        }

        // Guard: check barcode uniqueness if provided
        if (data.barcode) {
          const { data: barcodeExisting, error: barcodeCheckError } =
            await supabase
              .from("products")
              .select("id")
              .eq("barcode", data.barcode)
              .neq("id", id)
              .maybeSingle();

          if (barcodeCheckError) {
            console.error(
              "[useProducts] updateProduct barcode check:",
              barcodeCheckError.message,
            );
            setError(barcodeCheckError.message);
            return false;
          }

          if (barcodeExisting) {
            setError(
              `Barcode "${data.barcode}" sudah digunakan oleh produk lain`,
            );
            return false;
          }
        }

        const { error: updateError } = await supabase
          .from("products")
          .update({ ...data, updated_at: new Date().toISOString() })
          .eq("id", id);

        if (updateError) {
          console.error("[useProducts] updateProduct:", updateError.message);
          setError(updateError.message);
          return false;
        }

        await fetchProducts();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengupdate produk";
        console.error("[useProducts] updateProduct unexpected:", err);
        setError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchProducts],
  );

  // ── Delete (soft) ──────────────────────────────────────────────────────────

  const deleteProduct = useCallback(async (id: string): Promise<boolean> => {
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      // Soft delete: set is_active = false
      const { error: updateError } = await supabase
        .from("products")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) {
        console.error("[useProducts] deleteProduct:", updateError.message);
        setError(updateError.message);
        return false;
      }

      // Update local state optimistically
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, is_active: false, updated_at: new Date().toISOString() }
            : p,
        ),
      );
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghapus produk";
      console.error("[useProducts] deleteProduct unexpected:", err);
      setError(msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── Initial fetch ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ── Computed ───────────────────────────────────────────────────────────────

  const activeProducts = products.filter((p) => p.is_active !== false);

  const lowStockProducts = products.filter(
    (p) =>
      p.is_active !== false &&
      p.min_stock != null &&
      p.current_stock != null &&
      p.current_stock <= p.min_stock,
  );

  // ── Return ─────────────────────────────────────────────────────────────────

  return {
    products,
    activeProducts,
    lowStockProducts,
    isLoading,
    error,
    fetchProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
  };
}
