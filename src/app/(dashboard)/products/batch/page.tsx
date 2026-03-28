"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import {
  AlertTriangle,
  Layers3,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useUnits } from "@/hooks/useUnits";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared";
import { cn } from "@/lib/utils";

interface BatchRow {
  tempId: string;
  code: string;
  name: string;
  categoryId: string;
  baseUnitId: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minStock: number;
  isActive: boolean;
}

interface RowIssue {
  field: keyof BatchRow | "row";
  message: string;
}

function createRow(): BatchRow {
  return {
    tempId: nanoid(),
    code: `PRD-${nanoid(6).toUpperCase()}`,
    name: "",
    categoryId: "",
    baseUnitId: "",
    purchasePrice: 0,
    sellingPrice: 0,
    currentStock: 0,
    minStock: 0,
    isActive: true,
  };
}

function validateRow(
  row: BatchRow,
  existingCodes: Set<string>,
  rows: BatchRow[],
): RowIssue[] {
  const issues: RowIssue[] = [];
  const normalizedCode = row.code.trim().toLowerCase();

  if (!row.code.trim()) {
    issues.push({ field: "code", message: "Kode wajib diisi" });
  } else {
    if (existingCodes.has(normalizedCode)) {
      issues.push({ field: "code", message: "Kode sudah dipakai di produk lain" });
    }

    const duplicateCount = rows.filter(
      (candidate) => candidate.code.trim().toLowerCase() === normalizedCode,
    ).length;
    if (duplicateCount > 1) {
      issues.push({ field: "code", message: "Kode duplikat di batch ini" });
    }
  }

  if (!row.name.trim()) {
    issues.push({ field: "name", message: "Nama wajib diisi" });
  }

  if (!row.baseUnitId) {
    issues.push({ field: "baseUnitId", message: "Satuan dasar wajib dipilih" });
  }

  if (row.purchasePrice < 0) {
    issues.push({ field: "purchasePrice", message: "Harga beli tidak valid" });
  }

  if (row.sellingPrice < 0) {
    issues.push({ field: "sellingPrice", message: "Harga jual tidak valid" });
  }

  if (row.currentStock < 0) {
    issues.push({ field: "currentStock", message: "Stok awal tidak valid" });
  }

  if (row.minStock < 0) {
    issues.push({ field: "minStock", message: "Stok minimum tidak valid" });
  }

  return issues;
}

function RowErrorText({ issues }: { issues: RowIssue[] }) {
  if (issues.length === 0) return null;

  return (
    <p className="text-xs text-destructive">
      {issues[0].message}
    </p>
  );
}

export default function ProductBatchPage() {
  const router = useRouter();
  const supabase = createClient();
  const { products, fetchProducts } = useProducts();
  const { categories } = useCategories();
  const { activeUnits } = useUnits();

  const [rows, setRows] = useState<BatchRow[]>([createRow()]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (rows.length === 0) {
      setRows([createRow()]);
    }
  }, [rows.length]);

  const existingCodes = useMemo(
    () => new Set(products.map((product) => product.code.trim().toLowerCase())),
    [products],
  );

  const rowIssues = useMemo(() => {
    return rows.map((row) => ({
      tempId: row.tempId,
      issues: validateRow(row, existingCodes, rows),
    }));
  }, [rows, existingCodes]);

  const invalidCount = rowIssues.filter((item) => item.issues.length > 0).length;
  const validCount = rowIssues.length - invalidCount;
  const hasErrors = invalidCount > 0;

  const updateRow = <K extends keyof BatchRow>(
    tempId: string,
    key: K,
    value: BatchRow[K],
  ) => {
    setRows((current) =>
      current.map((row) => (row.tempId === tempId ? { ...row, [key]: value } : row)),
    );
  };

  const addRow = () => setRows((current) => [...current, createRow()]);

  const removeRow = (tempId: string) => {
    setRows((current) => current.filter((row) => row.tempId !== tempId));
  };

  const autofillCodes = () => {
    setRows((current) =>
      current.map((row, index) => ({
        ...row,
        code: row.code.trim() ? row.code : `PRD-${String(index + 1).padStart(4, "0")}`,
      })),
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (hasErrors) {
      toast.error("Periksa kembali validasi tiap baris sebelum menyimpan.");
      return;
    }

    setIsSubmitting(true);
    try {
      let createdCount = 0;

      for (const row of rows) {
        const { data: insertedProduct, error: insertError } = await supabase
          .from("products")
          .insert({
            code: row.code.trim().toUpperCase(),
            name: row.name.trim(),
            category_id: row.categoryId || null,
            base_unit_id: row.baseUnitId,
            purchase_price: row.purchasePrice,
            selling_price: row.sellingPrice,
            current_stock: row.currentStock,
            min_stock: row.minStock,
            is_active: row.isActive,
          })
          .select("id")
          .single();

        if (insertError || !insertedProduct) {
          throw new Error(
            insertError?.message ?? `Gagal menyimpan produk ${row.name}`,
          );
        }

        const { error: unitError } = await supabase.from("product_units").insert({
          product_id: insertedProduct.id,
          unit_id: row.baseUnitId,
          conversion_factor: 1,
          purchase_price: row.purchasePrice,
          selling_price: row.sellingPrice,
          is_base_unit: true,
          is_purchase_unit: true,
          is_selling_unit: true,
        });

        if (unitError) {
          throw new Error(
            `Produk "${row.name}" tersimpan, tetapi gagal menyimpan satuan dasar: ${unitError.message}`,
          );
        }

        createdCount += 1;
      }

      await fetchProducts();
      toast.success(`${createdCount} produk berhasil ditambahkan`);
      router.push("/products");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan batch produk";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Input Batch Produk"
        description="Tambah beberapa produk sekaligus dengan tabel input yang cepat dan aman."
        backHref="/products"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" type="button" onClick={autofillCodes}>
              <Wand2 className="mr-2 h-4 w-4" />
              Isi Kode Otomatis
            </Button>
            <Button type="button" variant="outline" onClick={addRow}>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Baris
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Layers3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{rows.length}</p>
              <p className="text-sm text-muted-foreground">Baris input</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{validCount}</p>
              <p className="text-sm text-muted-foreground">Siap simpan</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{invalidCount}</p>
              <p className="text-sm text-muted-foreground">Perlu perbaikan</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardContent className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1180px] text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="px-3 py-3 text-left font-medium">Kode *</th>
                    <th className="px-3 py-3 text-left font-medium">Nama *</th>
                    <th className="px-3 py-3 text-left font-medium">Kategori</th>
                    <th className="px-3 py-3 text-left font-medium">Satuan Dasar *</th>
                    <th className="px-3 py-3 text-right font-medium">Harga Beli *</th>
                    <th className="px-3 py-3 text-right font-medium">Harga Jual *</th>
                    <th className="px-3 py-3 text-right font-medium">Stok Awal</th>
                    <th className="px-3 py-3 text-right font-medium">Min Stok</th>
                    <th className="px-3 py-3 text-center font-medium">Aktif</th>
                    <th className="px-3 py-3 text-center font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const issues = rowIssues.find((item) => item.tempId === row.tempId)?.issues ?? [];

                    return (
                      <tr
                        key={row.tempId}
                        className={cn(
                          "border-b align-top",
                          issues.length > 0 && "bg-destructive/5",
                        )}
                      >
                        <td className="px-3 py-3">
                          <Input
                            value={row.code}
                            onChange={(event) =>
                              updateRow(row.tempId, "code", event.target.value)
                            }
                            placeholder="PRD-001"
                            className={cn(
                              "font-mono text-xs uppercase",
                              issues.some((item) => item.field === "code") &&
                                "border-destructive",
                            )}
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "code")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <Input
                            value={row.name}
                            onChange={(event) =>
                              updateRow(row.tempId, "name", event.target.value)
                            }
                            placeholder="Nama produk"
                            className={
                              issues.some((item) => item.field === "name")
                                ? "border-destructive"
                                : ""
                            }
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "name")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <Select
                            value={row.categoryId || "none"}
                            onValueChange={(value) =>
                              updateRow(
                                row.tempId,
                                "categoryId",
                                value === "none" ? "" : value,
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Opsional" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Tanpa kategori</SelectItem>
                              {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id}>
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-3 py-3">
                          <Select
                            value={row.baseUnitId || undefined}
                            onValueChange={(value) =>
                              updateRow(row.tempId, "baseUnitId", value)
                            }
                          >
                            <SelectTrigger
                              className={cn(
                                issues.some((item) => item.field === "baseUnitId") &&
                                  "border-destructive",
                              )}
                            >
                              <SelectValue placeholder="Pilih satuan" />
                            </SelectTrigger>
                            <SelectContent>
                              {activeUnits.map((unit) => (
                                <SelectItem key={unit.id} value={unit.id}>
                                  {unit.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "baseUnitId")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <CurrencyInput
                            value={row.purchasePrice}
                            onChange={(value) =>
                              updateRow(row.tempId, "purchasePrice", value)
                            }
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "purchasePrice")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <CurrencyInput
                            value={row.sellingPrice}
                            onChange={(value) =>
                              updateRow(row.tempId, "sellingPrice", value)
                            }
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "sellingPrice")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <Input
                            type="number"
                            min={0}
                            value={row.currentStock}
                            onChange={(event) =>
                              updateRow(
                                row.tempId,
                                "currentStock",
                                Number(event.target.value || 0),
                              )
                            }
                            className="text-right"
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "currentStock")}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <Input
                            type="number"
                            min={0}
                            value={row.minStock}
                            onChange={(event) =>
                              updateRow(
                                row.tempId,
                                "minStock",
                                Number(event.target.value || 0),
                              )
                            }
                            className="text-right"
                          />
                          <RowErrorText
                            issues={issues.filter((item) => item.field === "minStock")}
                          />
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Checkbox
                            checked={row.isActive}
                            onCheckedChange={(checked) =>
                              updateRow(row.tempId, "isActive", Boolean(checked))
                            }
                            aria-label={`Status aktif ${row.name || row.code}`}
                          />
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRow(row.tempId)}
                            disabled={rows.length === 1}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Panduan cepat</p>
          <ul className="mt-2 space-y-1">
            <li>• Kode, nama, satuan dasar, harga beli, dan harga jual wajib diisi.</li>
            <li>• Kategori bersifat opsional.</li>
            <li>• Baris merah menandakan data yang belum valid.</li>
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={addRow}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Baris
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={() => router.push("/products")}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting || hasErrors}>
              Simpan {rows.length} Produk
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
