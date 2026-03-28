"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckSquare2,
  FileDown,
  Eye,
  LayoutGrid,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Square,
  Table2,
  Trash2,
  Truck,
  Upload,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useProducts, type ProductWithRelations } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useSuppliers } from "@/hooks/useSuppliers";
import { usePermissions } from "@/hooks/usePermissions";
import { exportProductsToExcel } from "@/lib/excel/productTemplate";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import {
  ConfirmDialog,
  DataTable,
  FilterBar,
  PageHeader,
  StatusBadge,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ViewMode = "table" | "grid";

function getPrimarySupplier(product: ProductWithRelations): string | null {
  const primary = product.product_suppliers.find((supplier) => supplier.is_primary);
  return (
    primary?.suppliers?.name ??
    product.product_suppliers[0]?.suppliers?.name ??
    null
  );
}

function getSupplierNames(product: ProductWithRelations): string[] {
  return product.product_suppliers
    .map((supplier) => supplier.suppliers?.name)
    .filter((name): name is string => Boolean(name));
}

interface ProductActionMenuProps {
  product: ProductWithRelations;
  onDelete: (product: ProductWithRelations) => void;
  canEdit: boolean;
  canDelete: boolean;
}

function ProductActionMenu({
  product,
  onDelete,
  canEdit,
  canDelete,
}: ProductActionMenuProps) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Aksi produk</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => router.push(`/products/${product.id}`)}>
          <Eye className="mr-2 h-4 w-4" />
          Lihat Detail
        </DropdownMenuItem>
        {canEdit && (
          <DropdownMenuItem
            onClick={() => router.push(`/products/${product.id}/edit`)}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(product)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Nonaktifkan
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface ProductCardProps {
  product: ProductWithRelations;
  selected: boolean;
  onToggleSelect: (productId: string) => void;
  onDelete: (product: ProductWithRelations) => void;
  canEdit: boolean;
  canDelete: boolean;
}

function ProductCard({
  product,
  selected,
  onToggleSelect,
  onDelete,
  canEdit,
  canDelete,
}: ProductCardProps) {
  const category = product.categories;
  const isLowStock =
    product.min_stock != null &&
    product.current_stock != null &&
    product.current_stock <= product.min_stock;
  const isOutOfStock = (product.current_stock ?? 0) <= 0;
  const supplierNames = getSupplierNames(product);
  const primarySupplier = getPrimarySupplier(product);
  const baseUnit = product.product_units.find((unit) => unit.is_base_unit);
  const baseUnitName = baseUnit?.units?.name ?? "unit";

  return (
    <Card className="group overflow-hidden border-border/70 transition-all hover:shadow-md">
      <CardContent className="relative space-y-4 p-4">
        <div className="absolute right-4 top-4 z-10">
          <Checkbox
            checked={selected}
            onCheckedChange={() => onToggleSelect(product.id)}
            aria-label={`Pilih ${product.name}`}
          />
        </div>

        <div className="flex items-start gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
            {product.image_urls?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_urls[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <Package className="h-7 w-7 text-muted-foreground" />
            )}
          </div>

          <div className="min-w-0 flex-1 pr-8">
            <p className="truncate font-semibold leading-tight">{product.name}</p>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {product.code}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {category ? (
                <span
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: `${category.color ?? "#6b7280"}20`,
                    color: category.color ?? "#6b7280",
                  }}
                >
                  {category.name}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Belum ada kategori
                </span>
              )}
              {primarySupplier && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                  <Truck className="h-3 w-3" />
                  {primarySupplier}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 p-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Stok</p>
            <p
              className={cn(
                "font-semibold tabular-nums",
                isOutOfStock && "text-destructive",
                isLowStock && !isOutOfStock && "text-amber-600",
              )}
            >
              {product.current_stock ?? 0}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {baseUnitName}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Harga</p>
            <p className="font-semibold tabular-nums">
              {formatCurrency(product.selling_price ?? 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <StatusBadge status={product.is_active ? "active" : "inactive"} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Supplier</p>
            <p className="truncate text-xs text-foreground">
              {supplierNames.length > 0
                ? supplierNames.slice(0, 2).join(", ")
                : "Belum diassign"}
            </p>
          </div>
        </div>

        {product.min_stock != null && product.current_stock != null && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-xs",
              isLowStock
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700",
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isLowStock
                ? `Stok mendekati minimum (${product.min_stock})`
                : "Stok aman"}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" asChild className="flex-1">
            <Link href={`/products/${product.id}`}>Detail</Link>
          </Button>
          <ProductActionMenu
            product={product}
            onDelete={onDelete}
            canEdit={canEdit}
            canDelete={canDelete}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProductsPage() {
  const router = useRouter();
  const supabase = createClient();

  const { products, isLoading, error, deleteProduct, fetchProducts } =
    useProducts();
  const { categories } = useCategories();
  const { activeSuppliers } = useSuppliers();
  const { canCreate, canEdit, canDelete } = usePermissions();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [deleteState, setDeleteState] = useState<{
    open: boolean;
    product: ProductWithRelations | null;
  }>({ open: false, product: null });

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
    }, 300);

    return () => window.clearTimeout(handle);
  }, [search]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const textSearch =
        !debouncedSearch ||
        [
          product.name,
          product.code,
          product.barcode ?? "",
          product.description ?? "",
          product.categories?.name ?? "",
          ...getSupplierNames(product),
        ]
          .join(" ")
          .toLowerCase()
          .includes(debouncedSearch);

      const categoryMatch =
        !categoryFilter || product.category_id === categoryFilter;

      const supplierMatch =
        !supplierFilter ||
        product.product_suppliers.some(
          (supplier) => supplier.supplier_id === supplierFilter,
        );

      const statusMatch =
        !statusFilter ||
        (statusFilter === "active" && product.is_active === true) ||
        (statusFilter === "inactive" && product.is_active !== true);

      const isLowStock =
        product.min_stock != null &&
        product.current_stock != null &&
        product.current_stock <= product.min_stock;

      const stockMatch =
        !stockFilter ||
        (stockFilter === "available" &&
          (product.current_stock ?? 0) > 0 &&
          !isLowStock) ||
        (stockFilter === "low" && isLowStock) ||
        (stockFilter === "out" && (product.current_stock ?? 0) <= 0);

      return (
        textSearch && categoryMatch && supplierMatch && statusMatch && stockMatch
      );
    });
  }, [
    products,
    debouncedSearch,
    categoryFilter,
    supplierFilter,
    statusFilter,
    stockFilter,
  ]);

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) => products.some((product) => product.id === id)),
    );
  }, [products]);

  const selectedCount = selectedIds.length;
  const visibleIds = filteredProducts.map((product) => product.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const handleExportExcel = () => {
    if (filteredProducts.length === 0) {
      toast.info("Tidak ada produk untuk diekspor");
      return;
    }

    exportProductsToExcel(
      filteredProducts.map((product) => {
        const baseUnit = product.product_units.find((unit) => unit.is_base_unit);

        return {
          code: product.code,
          name: product.name,
          description: product.description ?? "",
          categoryName: product.categories?.name ?? "",
          unitName: baseUnit?.units?.name ?? "",
          purchasePrice: product.purchase_price ?? 0,
          sellingPrice: product.selling_price ?? 0,
          currentStock: product.current_stock ?? 0,
          minStock: product.min_stock ?? 0,
          isActive: product.is_active !== false,
        };
      }),
    );

    toast.success("Export Excel berhasil dibuat");
  };

  const toggleSelection = (productId: string) => {
    setSelectedIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  };

  const selectVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !visibleIds.includes(id)),
      );
      return;
    }

    setSelectedIds((current) => {
      const next = new Set(current);
      visibleIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const clearSelection = () => setSelectedIds([]);

  const handleDelete = async (product: ProductWithRelations) => {
    setDeleteState({ open: true, product });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteState.product) return;

    setDeleteLoading(true);
    try {
      const success = await deleteProduct(deleteState.product.id);
      if (success) {
        toast.success("Produk berhasil dinonaktifkan");
        setDeleteState({ open: false, product: null });
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDeactivate = async () => {
    if (selectedIds.length === 0) return;

    setBulkLoading(true);
    try {
      const { error: updateError } = await supabase
        .from("products")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .in("id", selectedIds);

      if (updateError) {
        throw new Error(updateError.message);
      }

      await fetchProducts();
      clearSelection();
      toast.success(`${selectedIds.length} produk berhasil dinonaktifkan`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menonaktifkan produk";
      toast.error(message);
    } finally {
      setBulkLoading(false);
    }
  };

  const columns: ColumnDef<ProductWithRelations>[] = [
    {
      id: "select",
      header: () => (
        <Checkbox
          checked={allVisibleSelected}
          onCheckedChange={selectVisible}
          aria-label="Pilih semua produk yang tampil"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedIds.includes(row.original.id)}
          onCheckedChange={() => toggleSelection(row.original.id)}
          aria-label={`Pilih ${row.original.name}`}
        />
      ),
      enableSorting: false,
    },
    {
      id: "product",
      header: "Produk",
      accessorFn: (row) => row.name,
      enableSorting: true,
      cell: ({ row }) => {
        const product = row.original;
        const category = product.categories;

        return (
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
              {product.image_urls?.[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.image_urls[0]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Package className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold leading-tight">
                {product.name}
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                {product.code}
              </p>
              <div className="mt-1 flex flex-wrap gap-2">
                {category ? (
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: `${category.color ?? "#6b7280"}20`,
                      color: category.color ?? "#6b7280",
                    }}
                  >
                    {category.name}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Tanpa kategori
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      id: "supplier",
      header: "Supplier",
      cell: ({ row }) => {
        const product = row.original;
        const supplierNames = getSupplierNames(product);
        if (supplierNames.length === 0) {
          return <span className="text-xs text-muted-foreground">Belum diassign</span>;
        }

        return (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">
              {supplierNames[0]}
            </span>
            {supplierNames.length > 1 && (
              <span className="text-xs text-muted-foreground">
                +{supplierNames.length - 1} supplier lain
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "stock",
      header: "Stok",
      enableSorting: true,
      cell: ({ row }) => {
        const product = row.original;
        const isLowStock =
          product.min_stock != null &&
          product.current_stock != null &&
          product.current_stock <= product.min_stock;
        const isOutOfStock = (product.current_stock ?? 0) <= 0;
        const baseUnit = product.product_units.find((unit) => unit.is_base_unit);

        return (
          <div className="text-right">
            <p
              className={cn(
                "font-semibold tabular-nums",
                isOutOfStock && "text-destructive",
                isLowStock && !isOutOfStock && "text-amber-600",
              )}
            >
              {product.current_stock ?? 0}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {baseUnit?.units?.name ?? "unit"}
              </span>
            </p>
            {isLowStock && !isOutOfStock && (
              <p className="mt-0.5 text-[10px] text-amber-600">
                Minimum {product.min_stock}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: "price",
      header: "Harga",
      enableSorting: true,
      cell: ({ row }) => (
        <div className="text-right">
          <p className="font-semibold tabular-nums">
            {formatCurrency(row.original.selling_price ?? 0)}
          </p>
          <p className="text-[10px] text-muted-foreground">
            Beli: {formatCurrency(row.original.purchase_price ?? 0)}
          </p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.is_active ? "active" : "inactive"} />
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <ProductActionMenu
          product={row.original}
          onDelete={handleDelete}
          canEdit={canEdit("products")}
          canDelete={canDelete("products")}
        />
      ),
    },
  ];

  const pageActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={handleExportExcel}>
        <FileDown className="mr-2 h-4 w-4" />
        Export Excel
      </Button>
      <Button
        variant={viewMode === "table" ? "default" : "outline"}
        size="sm"
        onClick={() => setViewMode("table")}
      >
        <Table2 className="mr-2 h-4 w-4" />
        Tabel
      </Button>
      <Button
        variant={viewMode === "grid" ? "default" : "outline"}
        size="sm"
        onClick={() => setViewMode("grid")}
      >
        <LayoutGrid className="mr-2 h-4 w-4" />
        Grid
      </Button>
      {visibleIds.length > 0 && (
        <Button variant="outline" size="sm" onClick={selectVisible}>
          {allVisibleSelected ? (
            <>
              <Square className="mr-2 h-4 w-4" />
              Hapus Pilihan Hasil
            </>
          ) : (
            <>
              <CheckSquare2 className="mr-2 h-4 w-4" />
              Pilih Hasil Tampil
            </>
          )}
        </Button>
      )}
      {selectedCount > 0 && (
        <Button
          variant="destructive"
          size="sm"
          onClick={handleBulkDeactivate}
          disabled={bulkLoading}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Nonaktifkan ({selectedCount})
        </Button>
      )}
      {selectedCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearSelection}>
          Reset Pilihan
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Produk"
        description="Kelola data produk, harga, supplier, dan stok toko."
        actions={
          <div className="flex gap-2">
            {canCreate("products") && (
              <>
                <Button
                  variant="outline"
                  onClick={() => router.push("/products/import")}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Import Excel
                </Button>
                <Button onClick={() => router.push("/products/new")}>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Produk
                </Button>
              </>
            )}
          </div>
        }
      />

      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Cari nama, kode, barcode, atau supplier...",
        }}
        filters={[
          {
            key: "category",
            label: "Kategori",
            value: categoryFilter,
            options: categories.map((category) => ({
              value: category.id,
              label: category.name,
            })),
            onChange: setCategoryFilter,
          },
          {
            key: "supplier",
            label: "Supplier",
            value: supplierFilter,
            options: activeSuppliers.map((supplier) => ({
              value: supplier.id,
              label: supplier.name,
            })),
            onChange: setSupplierFilter,
          },
          {
            key: "status",
            label: "Status",
            value: statusFilter,
            options: [
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Non-aktif" },
            ],
            onChange: setStatusFilter,
          },
          {
            key: "stock",
            label: "Stok",
            value: stockFilter,
            options: [
              { value: "available", label: "Tersedia" },
              { value: "low", label: "Rendah" },
              { value: "out", label: "Habis" },
            ],
            onChange: setStockFilter,
          },
        ]}
        onClear={() => {
          setSearch("");
          setCategoryFilter("");
          setSupplierFilter("");
          setStatusFilter("");
          setStockFilter("");
        }}
        actions={pageActions}
      />

      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">
            {products.length}
          </span>{" "}
          total produk
        </span>
        <span className="h-1 w-1 rounded-full bg-border" />
        <span>
          <span className="font-semibold text-emerald-600">
            {products.filter((product) => product.is_active !== false).length}
          </span>{" "}
          aktif
        </span>
        <span className="h-1 w-1 rounded-full bg-border" />
        <span>
          <span className="font-semibold text-amber-600">
            {
              products.filter(
                (product) =>
                  product.min_stock != null &&
                  product.current_stock != null &&
                  product.current_stock <= product.min_stock,
              ).length
            }
          </span>{" "}
          stok rendah
        </span>
        {selectedCount > 0 && (
          <>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>
              <span className="font-semibold text-foreground">
                {selectedCount}
              </span>{" "}
              dipilih
            </span>
          </>
        )}
      </div>

      {viewMode === "table" ? (
        <DataTable
          columns={columns}
          data={filteredProducts}
          isLoading={isLoading}
          showSearch={false}
          pageSize={10}
          emptyStateTitle="Tidak ada produk"
          emptyStateDescription="Coba ubah filter atau tambahkan produk baru."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            selected={selectedIds.includes(product.id)}
            onToggleSelect={toggleSelection}
            onDelete={handleDelete}
            canEdit={canEdit("products")}
            canDelete={canDelete("products")}
          />
        ))}
      </div>
      )}

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) =>
          setDeleteState((current) => ({
            ...current,
            open,
          }))
        }
        title="Nonaktifkan Produk"
        description={`Apakah Anda yakin ingin menonaktifkan produk "${deleteState.product?.name ?? ""}"? Produk tidak akan muncul di transaksi aktif.`}
        confirmLabel="Nonaktifkan"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        isLoading={deleteLoading}
      />
    </div>
  );
}
