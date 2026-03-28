/**
 * Product Excel Import / Export Helpers
 *
 * Provides functions to:
 *  1. Download a blank product import template (.xlsx)
 *  2. Export existing product data to Excel
 *  3. Parse an uploaded Excel file and validate each row
 */

import * as XLSX from "xlsx";
import {
  buildStyledWorkbook,
  downloadWorkbook,
  parseExcelFile,
} from "@/lib/utils/excel";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ProductRow {
  code: string;
  name: string;
  description?: string;
  categoryName: string;
  unitName: string;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minStock: number;
  isActive: boolean;
}

export interface ProductImportRow {
  code: string;
  name: string;
  description?: string;
  categoryName: string;
  unitName: string;
  purchasePrice: number;
  sellingPrice: number;
  initialStock: number;
  minStock: number;
}

export interface ImportError {
  row: number;
  field: string;
  message: string;
}

export interface ProductParseResult {
  valid: ProductImportRow[];
  errors: ImportError[];
}

// ---------------------------------------------------------------------------
// Template column definitions
// ---------------------------------------------------------------------------

const TEMPLATE_HEADERS = [
  "Kode Produk *",
  "Nama Produk *",
  "Deskripsi",
  "Kategori *",
  "Satuan Dasar *",
  "Harga Beli *",
  "Harga Jual *",
  "Stok Awal",
  "Stok Minimum",
];

/** Example rows shown in the template so importers understand the format */
const EXAMPLE_ROWS = [
  [
    "PRD-001",
    "Pupuk Urea 50kg",
    "Pupuk nitrogen untuk tanaman padi",
    "Pupuk",
    "Karung",
    250000,
    320000,
    50,
    10,
  ],
  [
    "PRD-002",
    "Pestisida Roundup 1L",
    "",
    "Pestisida",
    "Botol",
    85000,
    110000,
    30,
    5,
  ],
];

// ---------------------------------------------------------------------------
// Export column definitions (for existing product data)
// ---------------------------------------------------------------------------

const EXPORT_COLUMNS: Array<{
  label: string;
  key: keyof ProductRow | string;
  width?: number;
  align?: "left" | "right" | "center";
}> = [
  { label: "Kode Produk", key: "code", width: 14 },
  { label: "Nama Produk", key: "name", width: 30 },
  { label: "Deskripsi", key: "description", width: 28 },
  { label: "Kategori", key: "categoryName", width: 18 },
  { label: "Satuan Dasar", key: "unitName", width: 14 },
  { label: "Harga Beli", key: "purchasePrice", width: 16, align: "right" },
  { label: "Harga Jual", key: "sellingPrice", width: 16, align: "right" },
  { label: "Stok Saat Ini", key: "currentStock", width: 14, align: "right" },
  { label: "Stok Minimum", key: "minStock", width: 14, align: "right" },
  { label: "Status", key: "isActive", width: 12 },
];

// ---------------------------------------------------------------------------
// 1. Download blank template
// ---------------------------------------------------------------------------

/**
 * Generate and trigger download of a blank product import template.
 * Includes a header row, one example row (grayed), and an instructions sheet.
 */
export function downloadProductTemplate(): void {
  const wb = XLSX.utils.book_new();

  // ---- Template sheet ----
  const aoa: (string | number)[][] = [TEMPLATE_HEADERS, ...EXAMPLE_ROWS];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Column widths
  ws["!cols"] = [
    { wch: 14 }, // Kode Produk
    { wch: 32 }, // Nama Produk
    { wch: 30 }, // Deskripsi
    { wch: 18 }, // Kategori
    { wch: 14 }, // Satuan Dasar
    { wch: 14 }, // Harga Beli
    { wch: 14 }, // Harga Jual
    { wch: 12 }, // Stok Awal
    { wch: 14 }, // Stok Minimum
  ];

  // Style header row
  for (let c = 0; c < TEMPLATE_HEADERS.length; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c });
    if (!ws[cellRef]) continue;
    ws[cellRef].s = {
      font: { bold: true, color: { rgb: "FFFFFF" }, sz: 10 },
      fill: { patternType: "solid", fgColor: { rgb: "16A34A" } },
      alignment: { horizontal: "center", vertical: "center", wrapText: true },
      border: { bottom: { style: "medium", color: { rgb: "15803D" } } },
    };
  }

  // Style example rows (italic, muted)
  for (let r = 1; r <= EXAMPLE_ROWS.length; r++) {
    for (let c = 0; c < TEMPLATE_HEADERS.length; c++) {
      const cellRef = XLSX.utils.encode_cell({ r, c });
      if (!ws[cellRef]) continue;
      ws[cellRef].s = {
        font: { italic: true, color: { rgb: "9CA3AF" }, sz: 9 },
        fill: { patternType: "solid", fgColor: { rgb: "F9FAFB" } },
      };
    }
  }

  ws["!rows"] = [{ hpx: 22 }]; // header row height

  XLSX.utils.book_append_sheet(wb, ws, "Template Produk");

  // ---- Instructions sheet ----
  const instructionRows = [
    ["PANDUAN PENGISIAN TEMPLATE IMPOR PRODUK"],
    [""],
    ["Kolom", "Keterangan", "Wajib?", "Contoh"],
    [
      "Kode Produk",
      "Kode unik produk (alfanumerik, dash, underscore). Maks 20 karakter.",
      "Ya",
      "PRD-001",
    ],
    [
      "Nama Produk",
      "Nama lengkap produk. Maks 200 karakter.",
      "Ya",
      "Pupuk Urea 50kg",
    ],
    [
      "Deskripsi",
      "Keterangan tambahan produk (opsional).",
      "Tidak",
      "Pupuk nitrogen untuk padi",
    ],
    [
      "Kategori",
      "Nama kategori yang sudah ada di sistem. Penulisan harus tepat.",
      "Ya",
      "Pupuk",
    ],
    [
      "Satuan Dasar",
      "Nama satuan yang sudah ada di sistem. Penulisan harus tepat.",
      "Ya",
      "Karung",
    ],
    [
      "Harga Beli",
      "Harga beli (HPP) dalam Rupiah. Angka bulat tanpa titik/koma.",
      "Ya",
      "250000",
    ],
    [
      "Harga Jual",
      "Harga jual ke pelanggan. Harus >= Harga Beli.",
      "Ya",
      "320000",
    ],
    [
      "Stok Awal",
      "Jumlah stok awal saat impor. Default 0 jika kosong.",
      "Tidak",
      "50",
    ],
    [
      "Stok Minimum",
      "Batas minimum stok sebelum peringatan. Default 0 jika kosong.",
      "Tidak",
      "10",
    ],
    [""],
    ["CATATAN PENTING:"],
    ["- Hapus baris contoh (baris 2 & 3) sebelum mengimpor."],
    [
      "- Kode Produk harus unik, tidak boleh duplikat dalam file maupun sistem.",
    ],
    ["- Pastikan nama Kategori dan Satuan sudah terdaftar di sistem."],
    ["- Harga harus berupa angka positif (tanpa format Rp atau titik ribuan)."],
    ["- File maksimal 5000 baris."],
  ];

  const wsInstr = XLSX.utils.aoa_to_sheet(instructionRows);
  wsInstr["!cols"] = [{ wch: 18 }, { wch: 55 }, { wch: 10 }, { wch: 28 }];

  // Style title
  if (wsInstr["A1"]) {
    wsInstr["A1"].s = {
      font: { bold: true, sz: 13, color: { rgb: "15803D" } },
    };
  }
  // Style column headers
  ["A3", "B3", "C3", "D3"].forEach((ref) => {
    if (!wsInstr[ref]) return;
    wsInstr[ref].s = {
      font: { bold: true, color: { rgb: "FFFFFF" } },
      fill: { patternType: "solid", fgColor: { rgb: "374151" } },
    };
  });

  XLSX.utils.book_append_sheet(wb, wsInstr, "Panduan");

  downloadWorkbook(wb, "Template_Import_Produk.xlsx");
}

// ---------------------------------------------------------------------------
// 2. Export existing products to Excel
// ---------------------------------------------------------------------------

/**
 * Export an array of product rows to a downloadable Excel file.
 * The file includes a header row with styling and auto-sized columns.
 */
export function exportProductsToExcel(products: ProductRow[]): void {
  const rows = products.map((p) => ({
    code: p.code,
    name: p.name,
    description: p.description ?? "",
    categoryName: p.categoryName,
    unitName: p.unitName,
    purchasePrice: p.purchasePrice,
    sellingPrice: p.sellingPrice,
    currentStock: p.currentStock,
    minStock: p.minStock,
    isActive: p.isActive ? "Aktif" : "Nonaktif",
  }));

  const wb = buildStyledWorkbook({
    sheetName: "Daftar Produk",
    headers: EXPORT_COLUMNS.map((c) => ({
      label: c.label,
      key: c.key,
      width: c.width,
    })),
    rows,
    summaryRows: [
      { label: "Total Produk", value: products.length },
      {
        label: "Produk Aktif",
        value: products.filter((p) => p.isActive).length,
      },
      {
        label: "Produk Nonaktif",
        value: products.filter((p) => !p.isActive).length,
      },
      {
        label: "Stok di Bawah Minimum",
        value: products.filter((p) => p.currentStock < p.minStock).length,
      },
    ],
  });

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  downloadWorkbook(wb, `Produk_Export_${timestamp}.xlsx`);
}

// ---------------------------------------------------------------------------
// 3. Parse and validate an uploaded product Excel file
// ---------------------------------------------------------------------------

/** Map raw Excel column header variants to our canonical field names */
const COLUMN_MAP: Record<string, keyof ProductImportRow | "skip"> = {
  "kode produk *": "code",
  "kode produk": "code",
  "nama produk *": "name",
  "nama produk": "name",
  deskripsi: "description",
  "kategori *": "categoryName",
  kategori: "categoryName",
  "satuan dasar *": "unitName",
  "satuan dasar": "unitName",
  satuan: "unitName",
  "harga beli *": "purchasePrice",
  "harga beli": "purchasePrice",
  "harga jual *": "sellingPrice",
  "harga jual": "sellingPrice",
  "stok awal": "initialStock",
  stok: "initialStock",
  "stok minimum": "minStock",
  "stok min": "minStock",
};

const NUMERIC_FIELDS: Array<keyof ProductImportRow> = [
  "purchasePrice",
  "sellingPrice",
  "initialStock",
  "minStock",
];

const REQUIRED_FIELDS: Array<keyof ProductImportRow> = [
  "code",
  "name",
  "categoryName",
  "unitName",
  "purchasePrice",
  "sellingPrice",
];

function normalizeHeader(raw: string): string {
  return raw.toString().toLowerCase().trim();
}

function parseNumeric(value: unknown): number {
  if (typeof value === "number") return Math.round(value);
  if (typeof value === "string") {
    // Strip currency formatting (Rp, dots, commas)
    const cleaned = value.replace(/[^0-9.-]/g, "").replace(",", ".");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : Math.round(parsed);
  }
  return 0;
}

function validateRow(row: ProductImportRow, rowIndex: number): ImportError[] {
  const errors: ImportError[] = [];

  // Required field checks
  for (const field of REQUIRED_FIELDS) {
    const val = row[field];
    if (val === undefined || val === null || String(val).trim() === "") {
      errors.push({
        row: rowIndex,
        field,
        message: `Kolom "${field}" wajib diisi`,
      });
    }
  }

  // Code format: alphanumeric + dash/underscore, max 20
  if (row.code && !/^[A-Za-z0-9_-]{1,20}$/.test(row.code)) {
    errors.push({
      row: rowIndex,
      field: "code",
      message:
        "Kode produk hanya boleh huruf, angka, dash (-), underscore (_), maks 20 karakter",
    });
  }

  // Name max length
  if (row.name && row.name.length > 200) {
    errors.push({
      row: rowIndex,
      field: "name",
      message: "Nama produk maksimal 200 karakter",
    });
  }

  // Purchase price must be positive
  if (row.purchasePrice !== undefined && row.purchasePrice <= 0) {
    errors.push({
      row: rowIndex,
      field: "purchasePrice",
      message: "Harga beli harus lebih dari 0",
    });
  }

  // Selling price must be >= purchase price
  if (
    row.sellingPrice !== undefined &&
    row.purchasePrice !== undefined &&
    row.sellingPrice < row.purchasePrice
  ) {
    errors.push({
      row: rowIndex,
      field: "sellingPrice",
      message: "Harga jual tidak boleh lebih rendah dari harga beli",
    });
  }

  // Stock values must be non-negative
  if (row.initialStock !== undefined && row.initialStock < 0) {
    errors.push({
      row: rowIndex,
      field: "initialStock",
      message: "Stok awal tidak boleh negatif",
    });
  }

  if (row.minStock !== undefined && row.minStock < 0) {
    errors.push({
      row: rowIndex,
      field: "minStock",
      message: "Stok minimum tidak boleh negatif",
    });
  }

  return errors;
}

/**
 * Parse a user-uploaded Excel file and return valid rows + any errors.
 *
 * The parser is tolerant of column header variations (case-insensitive,
 * with or without asterisks).
 *
 * @param file  The File object from an <input type="file"> element.
 * @returns     Object with `valid` rows and `errors` per row.
 */
export async function parseProductsFromExcel(
  file: File,
): Promise<ProductParseResult> {
  const rawRows = await parseExcelFile(file);

  const valid: ProductImportRow[] = [];
  const errors: ImportError[] = [];

  if (rawRows.length === 0) {
    errors.push({
      row: 0,
      field: "file",
      message: "File tidak memiliki data.",
    });
    return { valid, errors };
  }

  // Build a column mapping from the actual headers in the file
  const firstRow = rawRows[0];
  const headerMapping: Record<string, keyof ProductImportRow | "skip"> = {};

  for (const rawKey of Object.keys(firstRow)) {
    const normalized = normalizeHeader(rawKey);
    const mapped = COLUMN_MAP[normalized];
    if (mapped) {
      headerMapping[rawKey] = mapped;
    }
  }

  // Validate that all required columns are present
  const foundFields = new Set(
    Object.values(headerMapping).filter((v) => v !== "skip"),
  );
  for (const required of REQUIRED_FIELDS) {
    if (!foundFields.has(required)) {
      errors.push({
        row: 0,
        field: required,
        message: `Kolom wajib tidak ditemukan dalam file: "${required}". Gunakan template yang disediakan.`,
      });
    }
  }

  // If critical columns are missing, stop parsing
  if (errors.length > 0) return { valid, errors };

  // Detect and skip example rows (code starts with 'PRD-00' pattern and is italic/example)
  // We simply skip rows where every field matches our sample data — heuristic: row.code === 'PRD-001'
  const seenCodes = new Set<string>();

  rawRows.forEach((rawRow, idx) => {
    // Excel row number = idx + 2 (1-based, header is row 1)
    const excelRow = idx + 2;

    // Build typed row — use a loose intermediate type to avoid indexed assignment errors,
    // then cast to ProductImportRow after validation.
    const mapped: Record<string, string | number | undefined> = {};

    for (const [rawKey, fieldName] of Object.entries(headerMapping)) {
      if (fieldName === "skip") continue;
      const rawValue = rawRow[rawKey];

      if (NUMERIC_FIELDS.includes(fieldName)) {
        mapped[fieldName] = parseNumeric(rawValue);
      } else {
        mapped[fieldName] =
          rawValue !== undefined && rawValue !== null
            ? String(rawValue).trim()
            : "";
      }
    }

    // Default optional numeric fields to 0
    if (mapped["initialStock"] === undefined) mapped["initialStock"] = 0;
    if (mapped["minStock"] === undefined) mapped["minStock"] = 0;

    // Skip completely empty rows (all string fields are empty)
    const allEmpty =
      !mapped["code"] &&
      !mapped["name"] &&
      !mapped["categoryName"] &&
      !mapped["unitName"];

    if (allEmpty) return;

    const row = mapped as unknown as ProductImportRow;

    // Check for duplicate codes within the file
    if (row.code) {
      const codeUpper = String(row.code).toUpperCase();
      if (seenCodes.has(codeUpper)) {
        errors.push({
          row: excelRow,
          field: "code",
          message: `Kode produk "${row.code}" duplikat dalam file`,
        });
        return;
      }
      seenCodes.add(codeUpper);
    }

    // Validate
    const rowErrors = validateRow(row, excelRow);
    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
    } else {
      valid.push(row);
    }
  });

  return { valid, errors };
}
