"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useCategories } from "@/hooks/useCategories";
import { useUnits } from "@/hooks/useUnits";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { downloadProductTemplate } from "@/lib/excel/productTemplate";
import { cn } from "@/lib/utils";

type ImportStep = "upload" | "mapping" | "preview" | "importing" | "done";

type ImportField =
  | "code"
  | "name"
  | "description"
  | "category_name"
  | "barcode"
  | "purchase_price"
  | "selling_price"
  | "current_stock"
  | "min_stock"
  | "unit_name"
  | "is_active";

type MappingValue = ImportField | "skip";

interface ParsedRow {
  rowNumber: number;
  data: {
    code: string;
    name: string;
    description?: string;
    category_name?: string;
    barcode?: string;
    purchase_price?: number;
    selling_price?: number;
    current_stock?: number;
    min_stock?: number;
    unit_name?: string;
    is_active?: boolean;
  };
  errors: string[];
}

const REQUIRED_FIELDS: ImportField[] = [
  "code",
  "name",
  "unit_name",
  "purchase_price",
  "selling_price",
];

const FIELD_OPTIONS: Array<{
  value: MappingValue;
  label: string;
  description: string;
}> = [
  { value: "skip", label: "Lewati", description: "Kolom tidak dipakai" },
  { value: "code", label: "Kode", description: "Kode unik produk" },
  { value: "name", label: "Nama", description: "Nama produk" },
  { value: "description", label: "Deskripsi", description: "Keterangan tambahan" },
  {
    value: "category_name",
    label: "Kategori",
    description: "Nama kategori yang sudah ada",
  },
  { value: "barcode", label: "Barcode", description: "Barcode produk" },
  {
    value: "purchase_price",
    label: "Harga Beli",
    description: "Harga modal / HPP",
  },
  {
    value: "selling_price",
    label: "Harga Jual",
    description: "Harga jual ke pelanggan",
  },
  {
    value: "current_stock",
    label: "Stok Awal",
    description: "Stok awal produk",
  },
  {
    value: "min_stock",
    label: "Stok Minimum",
    description: "Batas minimum stok",
  },
  {
    value: "unit_name",
    label: "Satuan Dasar",
    description: "Nama satuan dasar",
  },
  {
    value: "is_active",
    label: "Status Aktif",
    description: "Aktif / non-aktif",
  },
];

const FIELD_LABELS: Record<ImportField, string> = {
  code: "Kode",
  name: "Nama",
  description: "Deskripsi",
  category_name: "Kategori",
  barcode: "Barcode",
  purchase_price: "Harga Beli",
  selling_price: "Harga Jual",
  current_stock: "Stok Awal",
  min_stock: "Stok Minimum",
  unit_name: "Satuan Dasar",
  is_active: "Status Aktif",
};

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const normalized = String(value).replace(/[^\d,-]/g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toBoolean(value: unknown): boolean {
  const normalized = String(value ?? "").trim().toLowerCase();
  return ["1", "true", "ya", "yes", "aktif", "active"].includes(normalized);
}

function autoMapHeader(header: string): MappingValue {
  const normalized = normalizeHeader(header);
  const aliasMap: Record<ImportField, string[]> = {
    code: ["kode", "kodeproduk", "productcode", "sku"],
    name: ["nama", "namaproduk", "produk", "productname"],
    description: ["deskripsi", "keterangan", "desc"],
    category_name: ["kategori", "category", "categoryname"],
    barcode: ["barcode", "ean", "upc"],
    purchase_price: ["hargabeli", "hpp", "purchaseprice", "modal"],
    selling_price: ["hargajual", "price", "sellingprice"],
    current_stock: ["stokawal", "stok", "initialstock", "currentstock"],
    min_stock: ["stokminimum", "minimumstok", "minstock", "minimumstock"],
    unit_name: ["satuan", "satuandasar", "unit", "baseunit"],
    is_active: ["status", "aktif", "isactive"],
  };

  for (const [field, aliases] of Object.entries(aliasMap) as Array<
    [ImportField, string[]]
  >) {
    if (aliases.some((alias) => normalized.includes(alias))) {
      return field;
    }
  }

  return "skip";
}

function getFieldIndex(mapping: MappingValue[], field: ImportField): number {
  return mapping.findIndex((value) => value === field);
}

function buildParsedRows(
  rows: string[][],
  mapping: MappingValue[],
  categoryNames: Set<string>,
  unitNames: Set<string>,
): ParsedRow[] {
  return rows.map((row, index) => {
    const errors: string[] = [];
    const getValue = (field: ImportField): string => {
      const columnIndex = getFieldIndex(mapping, field);
      return columnIndex >= 0 ? String(row[columnIndex] ?? "").trim() : "";
    };

    const code = getValue("code");
    const name = getValue("name");
    const description = getValue("description");
    const category_name = getValue("category_name");
    const barcode = getValue("barcode");
    const purchase_price = toNumber(getValue("purchase_price"));
    const selling_price = toNumber(getValue("selling_price"));
    const current_stock = toNumber(getValue("current_stock"));
    const min_stock = toNumber(getValue("min_stock"));
    const unit_name = getValue("unit_name");
    const is_active = getValue("is_active")
      ? toBoolean(getValue("is_active"))
      : true;

    if (!code) errors.push("Kode produk wajib diisi");
    if (!name) errors.push("Nama produk wajib diisi");
    if (!unit_name) errors.push("Satuan dasar wajib diisi");
    if (purchase_price == null) errors.push("Harga beli wajib berupa angka");
    if (selling_price == null) errors.push("Harga jual wajib berupa angka");

    if (category_name && !categoryNames.has(category_name.toLowerCase())) {
      errors.push(`Kategori "${category_name}" tidak ditemukan`);
    }

    if (unit_name && !unitNames.has(unit_name.toLowerCase())) {
      errors.push(`Satuan "${unit_name}" tidak ditemukan`);
    }

    if (
      purchase_price != null &&
      selling_price != null &&
      selling_price < purchase_price
    ) {
      errors.push("Harga jual tidak boleh lebih kecil dari harga beli");
    }

    return {
      rowNumber: index + 2,
      data: {
        code,
        name,
        description: description || undefined,
        category_name: category_name || undefined,
        barcode: barcode || undefined,
        purchase_price,
        selling_price,
        current_stock: current_stock ?? 0,
        min_stock: min_stock ?? 0,
        unit_name: unit_name || undefined,
        is_active,
      },
      errors,
    };
  });
}

function MappingBadge({ value }: { value: MappingValue }) {
  const isSkip = value === "skip";

  return (
    <Badge
      variant={isSkip ? "secondary" : "outline"}
      className={cn("text-[10px]", !isSkip && "bg-primary/10 text-primary")}
    >
      {isSkip ? "Lewati" : FIELD_LABELS[value]}
    </Badge>
  );
}

export default function ProductImportPage() {
  const router = useRouter();
  const supabase = createClient();
  const { activeCategories } = useCategories();
  const { activeUnits } = useUnits();

  const [step, setStep] = useState<ImportStep>("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<MappingValue[]>([]);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importResults, setImportResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const categoryNames = useMemo(
    () => new Set(activeCategories.map((category) => category.name.toLowerCase())),
    [activeCategories],
  );

  const unitNames = useMemo(
    () => new Set(activeUnits.map((unit) => unit.name.toLowerCase())),
    [activeUnits],
  );

  const mappedFields = useMemo(
    () => mapping.filter((value) => value !== "skip") as ImportField[],
    [mapping],
  );

  const missingRequiredFields = useMemo(
    () =>
      REQUIRED_FIELDS.filter((field) => !mappedFields.includes(field)),
    [mappedFields],
  );

  const validRows = parsedRows.filter((row) => row.errors.length === 0);
  const invalidRows = parsedRows.filter((row) => row.errors.length > 0);

  useEffect(() => {
    if (!headers.length) return;
    setMapping(headers.map((header) => autoMapHeader(header)));
  }, [headers]);

  const parseWorkbook = async (file: File) => {
    setIsParsing(true);
    try {
      const XLSX = await import("xlsx");
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as string[][];

      if (!json.length) {
        throw new Error("File kosong");
      }

      const [firstRow, ...restRows] = json;
      const parsedHeaders = (firstRow ?? []).map((value) => String(value ?? "").trim());
      const cleanedRows = restRows.filter((row) =>
        row.some((cell) => cell !== undefined && cell !== null && String(cell).trim() !== ""),
      );

      if (parsedHeaders.length === 0) {
        throw new Error("Header tidak ditemukan");
      }

      setFileName(file.name);
      setHeaders(parsedHeaders);
      setRawRows(cleanedRows);
      setStep("mapping");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal membaca file import";
      toast.error(message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;

    const isValidFile =
      file.name.endsWith(".xlsx") ||
      file.name.endsWith(".xls") ||
      file.name.endsWith(".csv");

    if (!isValidFile) {
      toast.error("File harus berformat Excel (.xlsx, .xls) atau CSV");
      return;
    }

    void parseWorkbook(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files[0];
    handleFileChange(file ?? null);
  };

  const proceedToPreview = () => {
    if (missingRequiredFields.length > 0) {
      toast.error(
        `Kolom wajib belum dipetakan: ${missingRequiredFields
          .map((field) => FIELD_LABELS[field])
          .join(", ")}`,
      );
      return;
    }

    const nextRows = buildParsedRows(rawRows, mapping, categoryNames, unitNames);
    setParsedRows(nextRows);
    setStep("preview");
  };

  const handleImport = async () => {
    if (validRows.length === 0) {
      toast.error("Tidak ada baris valid untuk diimport");
      return;
    }

    setImporting(true);
    setStep("importing");

    try {
      let success = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const row of parsedRows) {
        if (row.errors.length > 0) {
          failed += 1;
          errors.push(`Baris ${row.rowNumber}: ${row.errors.join(", ")}`);
          continue;
        }

        const { data: duplicate, error: duplicateError } = await supabase
          .from("products")
          .select("id")
          .eq("code", row.data.code.trim().toUpperCase())
          .maybeSingle();

        if (duplicateError) {
          failed += 1;
          errors.push(`Baris ${row.rowNumber}: ${duplicateError.message}`);
          continue;
        }

        if (duplicate) {
          failed += 1;
          errors.push(`Baris ${row.rowNumber}: Kode "${row.data.code}" sudah digunakan`);
          continue;
        }

        const categoryId = row.data.category_name
          ? activeCategories.find(
              (category) =>
                category.name.toLowerCase() === row.data.category_name?.toLowerCase(),
            )?.id ?? null
          : null;

        const unitId = row.data.unit_name
          ? activeUnits.find(
              (unit) => unit.name.toLowerCase() === row.data.unit_name?.toLowerCase(),
            )?.id ?? null
          : null;

        const { data: insertedProduct, error: insertError } = await supabase
          .from("products")
          .insert({
            code: row.data.code.trim().toUpperCase(),
            name: row.data.name.trim(),
            description: row.data.description ?? null,
            category_id: categoryId,
            barcode: row.data.barcode ?? null,
            purchase_price: row.data.purchase_price ?? 0,
            selling_price: row.data.selling_price ?? 0,
            current_stock: row.data.current_stock ?? 0,
            min_stock: row.data.min_stock ?? 0,
            base_unit_id: unitId,
            is_active: row.data.is_active ?? true,
          })
          .select("id")
          .single();

        if (insertError || !insertedProduct) {
          failed += 1;
          errors.push(
            `Baris ${row.rowNumber}: ${insertError?.message ?? "Gagal menyimpan produk"}`,
          );
          continue;
        }

        if (unitId) {
          const { error: unitError } = await supabase.from("product_units").insert({
            product_id: insertedProduct.id,
            unit_id: unitId,
            conversion_factor: 1,
            purchase_price: row.data.purchase_price ?? 0,
            selling_price: row.data.selling_price ?? 0,
            is_base_unit: true,
            is_purchase_unit: true,
            is_selling_unit: true,
          });

          if (unitError) {
            failed += 1;
            errors.push(
              `Baris ${row.rowNumber}: Produk tersimpan, tetapi satuan dasar gagal disimpan: ${unitError.message}`,
            );
            continue;
          }
        }

        success += 1;
      }

      setImportResults({
        success,
        failed,
        errors: errors.slice(0, 10),
      });
      setStep("done");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal melakukan import";
      toast.error(message);
      setStep("preview");
    } finally {
      setImporting(false);
    }
  };

  const resetImport = () => {
    setStep("upload");
    setFileName(null);
    setHeaders([]);
    setRawRows([]);
    setMapping([]);
    setParsedRows([]);
    setImportResults(null);
  };

  if (step === "done") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Import Produk Selesai"
          description="Ringkasan hasil import produk dari file Excel"
          backHref="/products"
        />

        <Card>
          <CardContent className="space-y-6 py-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <Check className="h-8 w-8 text-emerald-600" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-semibold">Import selesai</h2>
              <p className="mt-1 text-muted-foreground">
                {importResults?.success ?? 0} produk berhasil diimport,{" "}
                {importResults?.failed ?? 0} gagal.
              </p>
              {fileName && (
                <p className="mt-2 text-xs text-muted-foreground">
                  File: {fileName}
                </p>
              )}
            </div>

            {importResults?.errors.length ? (
              <Alert variant="destructive" className="mx-auto max-w-2xl">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Baris yang gagal</AlertTitle>
                <AlertDescription>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                    {importResults.errors.map((message, index) => (
                      <li key={index}>{message}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="flex justify-center gap-3">
              <Button variant="outline" onClick={() => router.push("/products")}>
                Kembali ke Produk
              </Button>
              <Button onClick={resetImport}>Import Lagi</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === "importing") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Mengimport Produk"
          description="Mohon tunggu, proses import sedang berjalan."
        />

        <Card aria-busy={importing}>
          <CardContent className="py-16">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <FileSpreadsheet className="h-8 w-8 text-primary" />
              </div>
              <p className="text-muted-foreground">
                Mengimport {validRows.length} produk valid...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === "preview") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Preview Import Produk"
          description={`${parsedRows.length} baris data siap diperiksa`}
          backHref="/products"
          actions={
            <Button variant="outline" onClick={proceedToPreview}>
              Refresh Preview
            </Button>
          }
        />

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{validRows.length}</p>
                <p className="text-sm text-muted-foreground">Data valid</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{invalidRows.length}</p>
                <p className="text-sm text-muted-foreground">Data bermasalah</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mappedFields.length}</p>
                <p className="text-sm text-muted-foreground">Kolom dipetakan</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="px-4 py-3 text-left font-medium">Baris</th>
                    <th className="px-4 py-3 text-left font-medium">Kode</th>
                    <th className="px-4 py-3 text-left font-medium">Nama</th>
                    <th className="px-4 py-3 text-left font-medium">Kategori</th>
                    <th className="px-4 py-3 text-left font-medium">Satuan</th>
                    <th className="px-4 py-3 text-right font-medium">Harga Jual</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 20).map((row) => (
                    <tr key={row.rowNumber} className="border-b">
                      <td className="px-4 py-2 text-muted-foreground">
                        {row.rowNumber}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs">{row.data.code}</td>
                      <td className="px-4 py-2">{row.data.name}</td>
                      <td className="px-4 py-2">{row.data.category_name ?? "—"}</td>
                      <td className="px-4 py-2">{row.data.unit_name ?? "—"}</td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {row.data.selling_price != null
                          ? `Rp ${row.data.selling_price.toLocaleString("id-ID")}`
                          : "—"}
                      </td>
                      <td className="px-4 py-2">
                        {row.errors.length > 0 ? (
                          <Badge variant="destructive" className="text-xs">
                            {row.errors[0]}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-emerald-700 text-xs"
                          >
                            OK
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 20 && (
              <div className="border-t p-4 text-center text-sm text-muted-foreground">
                Menampilkan 20 dari {parsedRows.length} baris
              </div>
            )}
          </CardContent>
        </Card>

        {invalidRows.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Beberapa baris tidak valid</AlertTitle>
            <AlertDescription>
              Perbaiki baris yang bermasalah atau lanjutkan import hanya untuk
              baris valid.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => router.push("/products")}>
            Batal
          </Button>
          <Button onClick={handleImport} disabled={validRows.length === 0}>
            Import {validRows.length} Produk
          </Button>
        </div>
      </div>
    );
  }

  if (step === "mapping") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Mapping Kolom Import"
          description="Petakan kolom file Excel ke field produk yang benar."
          backHref="/products"
          actions={
            <div className="flex gap-2">
              <Button variant="outline" onClick={resetImport}>
                Ganti File
              </Button>
              <Button
                onClick={proceedToPreview}
                disabled={missingRequiredFields.length > 0 || isParsing}
              >
                Lihat Preview
              </Button>
            </div>
          }
        />

        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold">File terpilih</h2>
                <p className="text-sm text-muted-foreground">
                  {fileName ?? "Belum ada file"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={downloadProductTemplate}>
                <Download className="mr-2 h-4 w-4" />
                Download Template
              </Button>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Petunjuk mapping</AlertTitle>
              <AlertDescription>
                Kolom wajib harus dipetakan agar import bisa dilanjutkan.
              </AlertDescription>
            </Alert>

            <div className="overflow-hidden rounded-xl border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr className="border-b">
                      <th className="px-4 py-3 text-left font-medium">#</th>
                      <th className="px-4 py-3 text-left font-medium">Header File</th>
                      <th className="px-4 py-3 text-left font-medium">Contoh Data</th>
                      <th className="px-4 py-3 text-left font-medium">Mapping</th>
                    </tr>
                  </thead>
                  <tbody>
                    {headers.map((header, index) => (
                      <tr key={`${header}-${index}`} className="border-b">
                        <td className="px-4 py-3 text-muted-foreground">{index + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">{header || "Kolom tanpa nama"}</span>
                            <MappingBadge value={mapping[index] ?? "skip"} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {rawRows[0]?.[index] ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            value={mapping[index] ?? "skip"}
                            onValueChange={(value) =>
                              setMapping((current) => {
                                const next = [...current];
                                next[index] = value as MappingValue;
                                return next;
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih field" />
                            </SelectTrigger>
                            <SelectContent>
                              {FIELD_OPTIONS.map((option) => (
                                <SelectItem key={String(option.value)} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {missingRequiredFields.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Kolom wajib belum dipetakan</AlertTitle>
                <AlertDescription>
                  {missingRequiredFields.map((field) => FIELD_LABELS[field]).join(", ")}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={proceedToPreview}
                disabled={missingRequiredFields.length > 0 || isParsing}
              >
                Lihat Preview
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import Produk dari Excel"
        description="Upload file, petakan kolom, lalu preview sebelum import."
        backHref="/products"
      />

      <Card>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4">
              <h3 className="font-semibold">Download Template</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Gunakan template agar nama kolom sesuai dan mapping lebih cepat.
              </p>
              <div className="mt-3">
                <Button variant="outline" size="sm" onClick={downloadProductTemplate}>
                  <Download className="mr-2 h-4 w-4" />
                  Download Template
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4">
              <h3 className="font-semibold">Alur Import</h3>
              <ol className="mt-1 space-y-1 text-sm text-muted-foreground">
                <li>1. Upload file</li>
                <li>2. Mapping kolom</li>
                <li>3. Preview dan validasi</li>
                <li>4. Import baris valid</li>
              </ol>
            </div>
          </div>

          <div
            className={cn(
              "rounded-2xl border-2 border-dashed p-8 transition-colors",
              dragActive ? "border-primary bg-primary/5" : "border-border",
            )}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <label className="flex cursor-pointer flex-col items-center justify-center gap-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                {isParsing ? (
                  <FileSpreadsheet className="h-8 w-8 animate-pulse text-primary" />
                ) : (
                  <Upload className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div>
                <p className="font-medium">
                  Klik untuk upload atau drag & drop file Excel
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Format: .xlsx, .xls, atau .csv
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept=".xlsx,.xls,.csv"
                onChange={(event) =>
                  handleFileChange(event.target.files?.[0] ?? null)
                }
              />
            </label>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Petunjuk import</AlertTitle>
            <AlertDescription>
              Kode, nama, satuan dasar, harga beli, dan harga jual wajib tersedia
              di file.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
