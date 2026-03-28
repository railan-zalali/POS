"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Pencil,
  Phone,
  Mail,
  MapPin,
  Building2,
  User,
  Banknote,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSuppliers, type Supplier, type SupplierProduct } from "@/hooks/useSuppliers";
import { PageHeader, StatusBadge, FormSkeleton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

export default function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();
  const { getSupplierProducts } = useSuppliers();

  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);

  // Load supplier
  useEffect(() => {
    const loadSupplier = async () => {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("suppliers")
          .select("*")
          .eq("id", id)
          .single();

        if (error || !data) {
          router.push("/suppliers");
          return;
        }

        setSupplier(data as Supplier);
      } catch (err) {
        console.error("[SupplierDetailPage] loadSupplier:", err);
        router.push("/suppliers");
      } finally {
        setLoading(false);
      }
    };

    loadSupplier();
  }, [id, router]);

  // Load products
  useEffect(() => {
    const loadProducts = async () => {
      setProductsLoading(true);
      try {
        const data = await getSupplierProducts(id);
        setProducts(data);
      } catch (err) {
        console.error("[SupplierDetailPage] loadProducts:", err);
      } finally {
        setProductsLoading(false);
      }
    };

    if (id) {
      loadProducts();
    }
  }, [id, getSupplierProducts]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-6">
        <FormSkeleton />
      </div>
    );
  }

  if (!supplier) return null;

  // Check if primary supplier product
  const primaryProduct = products.find((p) =>
    p.product_suppliers?.[0]?.is_primary === true
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={supplier.name}
        description={`Kode: ${supplier.code}`}
        backHref="/suppliers"
        actions={
          <Button variant="outline" onClick={() => router.back()}>
            <Pencil className="h-4 w-4 mr-2" />
            Kembali
          </Button>
        }
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column - Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info Card */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-semibold">Informasi Supplier</h2>
              <StatusBadge status={supplier.is_active ? "active" : "inactive"} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              {/* Kode */}
              <div className="space-y-0.5">
                <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Building2 className="h-3 w-3" />
                  Kode Supplier
                </p>
                <p className="font-mono font-semibold tracking-wide">
                  {supplier.code}
                </p>
              </div>

              {/* PIC */}
              {supplier.pic_name && (
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <User className="h-3 w-3" />
                    Nama PIC
                  </p>
                  <p>{supplier.pic_name}</p>
                </div>
              )}

              {/* Phone */}
              {supplier.phone && (
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    No. Telepon/HP
                  </p>
                  <p>{supplier.phone}</p>
                </div>
              )}

              {/* Email */}
              {supplier.email && (
                <div className="space-y-0.5">
                  <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    Email
                  </p>
                  <p>{supplier.email}</p>
                </div>
              )}
            </div>

            {/* Address */}
            {supplier.address && (
              <div className="space-y-1 border-t border-border pt-4">
                <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  Alamat
                </p>
                <p className="text-sm leading-relaxed">{supplier.address}</p>
              </div>
            )}

            {/* Notes */}
            {supplier.notes && (
              <div className="space-y-1 border-t border-border pt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Catatan
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {supplier.notes}
                </p>
              </div>
            )}
          </div>

          {/* Bank Info Card */}
          {(supplier.bank_name || supplier.bank_account || supplier.bank_account_name) && (
            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-base font-semibold">Informasi Bank</h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
                {supplier.bank_name && (
                  <div className="space-y-0.5">
                    <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <Banknote className="h-3 w-3" />
                      Nama Bank
                    </p>
                    <p className="font-medium">{supplier.bank_name}</p>
                  </div>
                )}

                {supplier.bank_account && (
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      No. Rekening
                    </p>
                    <p className="font-mono">{supplier.bank_account}</p>
                  </div>
                )}

                {supplier.bank_account_name && (
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      Nama Rekening
                    </p>
                    <p>{supplier.bank_account_name}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column - Stats */}
        <div className="space-y-6">
          {/* Summary Card */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-5">
            <h2 className="text-base font-semibold">Ringkasan</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Total Produk</p>
                <p className="text-lg font-bold">{products.length}</p>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Produk Aktif</p>
                <p className="text-lg font-bold text-emerald-600">
                  {products.filter((p) => p.is_active !== false).length}
                </p>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Supplier Utama</p>
                <p className="text-sm">
                  {primaryProduct ? (
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      ✓ Ya
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </p>
              </div>

              {supplier.created_at && (
                <div className="border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    Ditambahkan pada {formatDate(supplier.created_at)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Products Tabs */}
      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">
            Produk Disupply
            {products.length > 0 && (
              <span className="ml-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold text-primary">
                {products.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-4">
          <div className="rounded-xl border border-border bg-card">
            {productsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <Package className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Belum ada produk</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Produk yang disupply oleh supplier ini akan muncul di sini
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-left">
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Produk
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-muted-foreground">
                        Kode di Supplier
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Harga Beli
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                        Stok
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">
                        Utama
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => {
                      const ps = product.product_suppliers?.[0];
                      
                      return (
                        <tr
                          key={product.id}
                          className="border-b border-border last:border-0 transition-colors hover:bg-muted/20"
                        >
                          <td className="px-4 py-3">
                            <div className="min-w-[200px]">
                              <p className="font-medium truncate">{product.name}</p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {product.code}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs">
                              {ps?.supplier_product_code || "—"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {ps?.purchase_price ? (
                              <span className="font-medium">
                                {formatCurrency(ps.purchase_price)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={cn(
                                "font-medium",
                                (product.current_stock ?? 0) <= 0 && "text-destructive",
                              )}
                            >
                              {product.current_stock ?? 0}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {ps?.is_primary ? (
                              <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                ✓ Utama
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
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
