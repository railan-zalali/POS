"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Pencil,
  Barcode,
  Tag,
  Hash,
  AlertTriangle,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useProducts, type ProductWithRelations } from "@/hooks/useProducts";
import {
  useStockMovements,
  type StockMovementWithProduct,
} from "@/hooks/useStockMovements";
import { PageHeader, StatusBadge, FormSkeleton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate, formatDateTime, isExpiringSoon } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/app";

type ProductBatch = Tables<"product_batches">;

// ─── Movement type translations ───────────────────────────────────────────────

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  purchase_in: "Penerimaan Barang",
  sale_out: "Penjualan",
  adjustment_in: "Penyesuaian Masuk",
  adjustment_out: "Penyesuaian Keluar",
  return_in: "Retur Masuk",
  return_out: "Retur Keluar",
};

const INBOUND_TYPES = ["purchase_in", "adjustment_in", "return_in"];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();

  const { getProduct } = useProducts();
  const { getProductMovements } = useStockMovements();

  const [product, setProduct] = useState<ProductWithRelations | null>(null);
  const [batches, setBatches] = useState<ProductBatch[]>([]);
  const [movements, setMovements] = useState<StockMovementWithProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [movementsLoading, setMovementsLoading] = useState(true);
  const [imageIdx, setImageIdx] = useState(0);

  // ── Load product + batches ──────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const supabase = createClient();

        const productData = await getProduct(id);
        if (!productData) {
          router.push("/products");
          return;
        }
        setProduct(productData);

        const { data: batchData } = await supabase
          .from("product_batches")
          .select("*")
          .eq("product_id", id)
          .order("received_date", { ascending: true });

        setBatches(batchData ?? []);
      } catch (err) {
        console.error("[ProductDetailPage] load:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, getProduct, router]);

  // ── Load stock movements ────────────────────────────────────────────────────
  useEffect(() => {
    const loadMovements = async () => {
      setMovementsLoading(true);
      try {
        const data = await getProductMovements(id);
        setMovements(data);
      } catch (err) {
        console.error("[ProductDetailPage] loadMovements:", err);
      } finally {
        setMovementsLoading(false);
      }
    };

    loadMovements();
  }, [id, getProductMovements]);

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-lg bg-muted animate-pulse" />
        <FormSkeleton />
      </div>
    );
  }

  if (!product) return null;

  // ── Derived values ──────────────────────────────────────────────────────────
  const images = product.image_urls ?? [];
  const isLowStock =
    product.min_stock != null &&
    product.current_stock != null &&
    product.current_stock <= product.min_stock;

  const baseUnit = product.product_units.find((u) => u.is_base_unit);
  const baseUnitName = baseUnit?.units?.name ?? "unit";

  const margin =
    product.purchase_price &&
    product.selling_price &&
    product.purchase_price > 0
      ? (
          ((product.selling_price - product.purchase_price) /
            product.purchase_price) *
          100
        ).toFixed(1)
      : null;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <PageHeader
        title={product.name}
        description={`Kode: ${product.code}`}
        backHref="/products"
        actions={
          <Button asChild>
            <Link href={`/products/${id}/edit`}>
              <Pencil className="h-4 w-4 mr-2" />
              Edit Produk
            </Link>
          </Button>
        }
      />

      {/* ── Main Grid ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column — spans 2 */}
        <div className="lg:col-span-2 space-y-6">
          {/* ── Info Card ─────────────────────────────────────────────── */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-semibold">Informasi Produk</h2>
              <StatusBadge status={product.is_active ? "active" : "inactive"} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              {/* Kode */}
              <div className="space-y-0.5">
                <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Hash className="h-3 w-3" />
                  Kode Produk
                </p>
                <p className="font-mono font-semibold tracking-wide">
                  {product.code}
                </p>
              </div>

              {/* Kategori */}
              <div className="space-y-0.5">
                <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Tag className="h-3 w-3" />
                  Kategori
                </p>
                <p>
                  {product.categories?.name ?? (
                    <span className="italic text-muted-foreground">
                      Belum dikategorikan
                    </span>
                  )}
                </p>
              </div>

              {/* Barcode */}
              {product.barcode && (
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Barcode className="h-3 w-3" />
                    Barcode
                  </p>
                  <p className="font-mono">{product.barcode}</p>
                </div>
              )}

              {/* Satuan Dasar */}
              {baseUnit && (
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Satuan Dasar
                  </p>
                  <p>{baseUnit.units?.name ?? "-"}</p>
                </div>
              )}
            </div>

            {/* Deskripsi */}
            {product.description && (
              <div className="space-y-1 border-t border-border pt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Deskripsi
                </p>
                <p className="text-sm leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Catatan */}
            {product.notes && (
              <div className="space-y-1 border-t border-border pt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Catatan
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {product.notes}
                </p>
              </div>
            )}
          </div>

          {/* ── Image Gallery ─────────────────────────────────────────── */}
          {images.length > 0 ? (
            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-base font-semibold">Galeri Gambar</h2>

              {/* Main image */}
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[imageIdx]}
                  alt={`${product.name} — gambar ${imageIdx + 1}`}
                  className="h-full w-full object-contain"
                />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Gambar sebelumnya"
                      onClick={() =>
                        setImageIdx((i) =>
                          i === 0 ? images.length - 1 : i - 1,
                        )
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Gambar berikutnya"
                      onClick={() =>
                        setImageIdx((i) => (i + 1) % images.length)
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/40 px-2 py-0.5 text-xs text-white">
                      {imageIdx + 1} / {images.length}
                    </span>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      aria-label={`Thumbnail ${idx + 1}`}
                      onClick={() => setImageIdx(idx)}
                      className={cn(
                        "relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors",
                        idx === imageIdx
                          ? "border-primary"
                          : "border-border hover:border-primary/50",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-14">
              <div className="mb-3 rounded-full border border-border bg-background p-3 shadow-sm">
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Belum ada gambar produk
              </p>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* ── Harga & Stok Card ─────────────────────────────────────── */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-5">
            <h2 className="text-base font-semibold">Harga &amp; Stok</h2>

            {/* Harga Jual — prominent */}
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Harga Jual
              </p>
              <p className="mt-1 text-2xl font-bold text-primary">
                {formatCurrency(product.selling_price ?? 0)}
              </p>
            </div>

            {/* Harga Beli + Margin */}
            <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Harga Beli</p>
                <p className="mt-0.5 text-sm font-medium">
                  {formatCurrency(product.purchase_price ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Margin</p>
                <p className="mt-0.5 text-sm font-medium">
                  {margin != null ? `${margin}%` : "-"}
                </p>
              </div>
            </div>

            {/* Stok section */}
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Stok Saat Ini</p>
                <div className="flex items-center gap-1.5">
                  {isLowStock && (
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                  )}
                  <p
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      isLowStock ? "text-destructive" : "text-foreground",
                    )}
                  >
                    {product.current_stock ?? 0} {baseUnitName}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Stok Minimum</p>
                <p className="text-sm font-medium tabular-nums">
                  {product.min_stock ?? 0} {baseUnitName}
                </p>
              </div>

              {isLowStock && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                  <span>Stok di bawah minimum — segera lakukan restok</span>
                </div>
              )}
            </div>
          </div>

          {/* ── Satuan Card ───────────────────────────────────────────── */}
          {product.product_units.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-6 space-y-3">
              <h2 className="text-base font-semibold">Satuan</h2>
              <div className="space-y-2">
                {product.product_units.map((pu) => (
                  <div
                    key={pu.id}
                    className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {pu.units?.name ?? "-"}
                      </span>
                      {pu.is_base_unit && (
                        <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          Dasar
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {pu.conversion_factor !== 1 && (
                        <span className="tabular-nums">
                          ×{pu.conversion_factor}
                        </span>
                      )}
                      {pu.is_selling_unit && (
                        <span className="text-green-600">Jual</span>
                      )}
                      {pu.is_purchase_unit && (
                        <span className="text-blue-600">Beli</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Supplier Card ─────────────────────────────────────────── */}
          {product.product_suppliers.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-6 space-y-3">
              <h2 className="text-base font-semibold">Supplier</h2>
              <div className="space-y-2">
                {product.product_suppliers.map((ps, idx) => (
                  <div
                    key={`${ps.supplier_id}-${idx}`}
                    className="rounded-lg bg-muted/30 px-3 py-2.5 text-sm space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">
                        {ps.suppliers?.name ?? "Supplier tidak ditemukan"}
                      </span>
                      {ps.is_primary && (
                        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          Utama
                        </span>
                      )}
                    </div>
                    {ps.purchase_price != null && ps.purchase_price > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Harga beli: {formatCurrency(ps.purchase_price)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Tabs ─────────────────────────────────────────────────── */}
      <Tabs defaultValue="batch">
        <TabsList>
          <TabsTrigger value="batch">
            Batch Stok
            {batches.length > 0 && (
              <span className="ml-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold text-primary">
                {batches.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="movements">
            Riwayat Pergerakan
            {movements.length > 0 && (
              <span className="ml-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold text-primary">
                {movements.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── Tab: Batch Stok ──────────────────────────────────────────── */}
        <TabsContent value="batch" className="mt-4">
          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border p-4">
              <h3 className="text-sm font-semibold">Data Batch / Lot</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Riwayat penerimaan barang dan informasi kadaluarsa per batch
              </p>
            </div>

            {batches.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <Package className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Belum ada data batch</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Data batch akan muncul setelah penerimaan barang (GRN)
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-left">
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        No. Batch
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Tgl Terima
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Tgl Kadaluarsa
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Stok Awal
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Stok Tersisa
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((batch) => {
                      const expiringSoon =
                        batch.status === "active" &&
                        isExpiringSoon(batch.expire_date, 30);

                      return (
                        <tr
                          key={batch.id}
                          className="border-b border-border last:border-0 transition-colors hover:bg-muted/20"
                        >
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs">
                              {batch.batch_number}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {formatDate(batch.received_date)}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {batch.expire_date ? (
                              <span
                                className={cn(
                                  expiringSoon
                                    ? "font-semibold text-red-600"
                                    : "",
                                )}
                              >
                                {formatDate(batch.expire_date)}
                                {expiringSoon && (
                                  <span className="ml-1 text-[10px]">
                                    ⚠️ Segera
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {batch.initial_qty}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            <span
                              className={cn(
                                batch.remaining_qty === 0
                                  ? "text-muted-foreground"
                                  : batch.remaining_qty <
                                      batch.initial_qty * 0.2
                                    ? "font-semibold text-amber-600"
                                    : "",
                              )}
                            >
                              {batch.remaining_qty}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={batch.status ?? "active"} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Tab: Riwayat Pergerakan ───────────────────────────────────── */}
        <TabsContent value="movements" className="mt-4">
          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border p-4">
              <h3 className="text-sm font-semibold">Riwayat Pergerakan Stok</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Semua transaksi masuk dan keluar untuk produk ini
              </p>
            </div>

            {movementsLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : movements.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <ArrowUpDown className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">
                  Belum ada riwayat pergerakan
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Riwayat akan tercatat secara otomatis setelah ada transaksi
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-left">
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Tanggal
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Tipe
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Qty Masuk
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Qty Keluar
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Saldo
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Referensi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((mv) => {
                      const movType = mv.movement_type ?? "";
                      const isInbound = INBOUND_TYPES.includes(movType);
                      const typeLabel =
                        MOVEMENT_TYPE_LABELS[movType] ?? movType;

                      return (
                        <tr
                          key={mv.id}
                          className="border-b border-border last:border-0 transition-colors hover:bg-muted/20"
                        >
                          <td className="px-4 py-3 text-xs">
                            {formatDateTime(mv.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {isInbound ? (
                                <TrendingUp className="h-3.5 w-3.5 shrink-0 text-green-600" />
                              ) : (
                                <TrendingDown className="h-3.5 w-3.5 shrink-0 text-red-500" />
                              )}
                              <span className="text-xs">{typeLabel}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-xs">
                            {isInbound ? (
                              <span className="font-medium text-green-700">
                                +{mv.quantity}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-xs">
                            {!isInbound ? (
                              <span className="font-medium text-red-600">
                                -{mv.quantity}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-xs font-medium">
                            {mv.stock_after ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {mv.reference_number ? (
                              <span className="font-mono">
                                {mv.reference_number}
                              </span>
                            ) : mv.notes ? (
                              <span className="line-clamp-1">{mv.notes}</span>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
