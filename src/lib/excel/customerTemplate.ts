/**
 * Customer Excel Import / Export Helpers
 *
 * Provides functions to:
 *  1. Download a blank customer import template (.xlsx)
 *  2. Export existing customer data to Excel
 *  3. Parse an uploaded Excel file and validate each row
 */

import * as XLSX from 'xlsx'
import { buildStyledWorkbook, downloadWorkbook, parseExcelFile } from '@/lib/utils/excel'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CustomerRow {
  nik?: string
  name: string
  phone?: string
  email?: string
  address?: string
  village?: string
  district?: string
  regency?: string
  creditLimit?: number
  totalPurchases?: number
  totalDebt?: number
  isActive?: boolean
  createdAt?: string
}

export interface CustomerImportRow {
  nik?: string
  name: string
  phone?: string
  email?: string
  address?: string
  village?: string
  district?: string
  regency?: string
  creditLimit?: number
}

export interface ImportError {
  row: number
  field: string
  message: string
}

export interface CustomerParseResult {
  valid: CustomerImportRow[]
  errors: ImportError[]
}

// ---------------------------------------------------------------------------
// Template column definitions
// ---------------------------------------------------------------------------

const TEMPLATE_HEADERS = [
  'NIK (16 digit)',
  'Nama Pelanggan *',
  'No. Telepon',
  'Email',
  'Alamat',
  'Kelurahan / Desa',
  'Kecamatan',
  'Kabupaten / Kota',
  'Limit Kredit (Rp)',
]

/** Example rows shown in the template */
const EXAMPLE_ROWS: (string | number)[][] = [
  [
    '3578010101010001',
    'Budi Santoso',
    '081234567890',
    'budi@email.com',
    'Jl. Mawar No. 12',
    'Karangploso',
    'Karangploso',
    'Malang',
    5000000,
  ],
  [
    '',
    'Siti Aminah',
    '085678901234',
    '',
    'Jl. Melati No. 5',
    'Kepanjen',
    'Kepanjen',
    'Malang',
    0,
  ],
]

// ---------------------------------------------------------------------------
// Export column definitions
// ---------------------------------------------------------------------------

const EXPORT_COLUMNS: Array<{
  label: string
  key: string
  width?: number
}> = [
  { label: 'NIK',                key: 'nik',            width: 20 },
  { label: 'Nama Pelanggan',     key: 'name',           width: 28 },
  { label: 'No. Telepon',        key: 'phone',          width: 18 },
  { label: 'Email',              key: 'email',          width: 26 },
  { label: 'Alamat',             key: 'address',        width: 32 },
  { label: 'Kelurahan / Desa',   key: 'village',        width: 20 },
  { label: 'Kecamatan',          key: 'district',       width: 20 },
  { label: 'Kabupaten / Kota',   key: 'regency',        width: 20 },
  { label: 'Limit Kredit',       key: 'creditLimit',    width: 16 },
  { label: 'Total Pembelian',    key: 'totalPurchases', width: 18 },
  { label: 'Total Hutang',       key: 'totalDebt',      width: 16 },
  { label: 'Status',             key: 'isActive',       width: 12 },
  { label: 'Terdaftar Sejak',    key: 'createdAt',      width: 18 },
]

// ---------------------------------------------------------------------------
// 1. Download blank template
// ---------------------------------------------------------------------------

/**
 * Generate and trigger download of a blank customer import template.
 * Includes header row, two example rows, and a separate instructions sheet.
 */
export function downloadCustomerTemplate(): void {
  const wb = XLSX.utils.book_new()

  // ---- Template sheet ----
  const aoa: (string | number)[][] = [TEMPLATE_HEADERS, ...EXAMPLE_ROWS]
  const ws = XLSX.utils.aoa_to_sheet(aoa)

  // Column widths
  ws['!cols'] = [
    { wch: 20 }, // NIK
    { wch: 30 }, // Nama
    { wch: 18 }, // Telepon
    { wch: 28 }, // Email
    { wch: 34 }, // Alamat
    { wch: 22 }, // Kelurahan
    { wch: 20 }, // Kecamatan
    { wch: 22 }, // Kabupaten
    { wch: 18 }, // Limit Kredit
  ]

  // Header row height
  ws['!rows'] = [{ hpx: 22 }]

  // Style header row — green background, white bold text
  for (let c = 0; c < TEMPLATE_HEADERS.length; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c })
    if (!ws[cellRef]) continue
    ws[cellRef].s = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 10 },
      fill: { patternType: 'solid', fgColor: { rgb: '16A34A' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: { bottom: { style: 'medium', color: { rgb: '15803D' } } },
    }
  }

  // Style example rows — italic, light gray
  for (let r = 1; r <= EXAMPLE_ROWS.length; r++) {
    for (let c = 0; c < TEMPLATE_HEADERS.length; c++) {
      const cellRef = XLSX.utils.encode_cell({ r, c })
      if (!ws[cellRef]) continue
      ws[cellRef].s = {
        font: { italic: true, color: { rgb: '9CA3AF' }, sz: 9 },
        fill: { patternType: 'solid', fgColor: { rgb: 'F9FAFB' } },
      }
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Template Pelanggan')

  // ---- Instructions sheet ----
  const instructionRows: (string | number)[][] = [
    ['PANDUAN PENGISIAN TEMPLATE IMPOR PELANGGAN'],
    [''],
    ['Kolom', 'Keterangan', 'Wajib?', 'Format / Contoh'],
    [
      'NIK',
      'Nomor Induk Kependudukan. Harus tepat 16 digit angka.',
      'Tidak',
      '3578010101010001',
    ],
    [
      'Nama Pelanggan',
      'Nama lengkap pelanggan. Maks 100 karakter.',
      'Ya',
      'Budi Santoso',
    ],
    [
      'No. Telepon',
      'Nomor HP Indonesia. Format: 08xxx atau +628xxx.',
      'Tidak',
      '081234567890',
    ],
    [
      'Email',
      'Alamat email pelanggan (opsional).',
      'Tidak',
      'budi@email.com',
    ],
    [
      'Alamat',
      'Alamat lengkap jalan / nomor rumah.',
      'Tidak',
      'Jl. Mawar No. 12',
    ],
    [
      'Kelurahan / Desa',
      'Nama kelurahan atau desa.',
      'Tidak',
      'Karangploso',
    ],
    [
      'Kecamatan',
      'Nama kecamatan.',
      'Tidak',
      'Karangploso',
    ],
    [
      'Kabupaten / Kota',
      'Nama kabupaten atau kota.',
      'Tidak',
      'Malang',
    ],
    [
      'Limit Kredit (Rp)',
      'Batas kredit dalam Rupiah. Isi 0 jika tidak ada kredit. Angka bulat.',
      'Tidak',
      '5000000',
    ],
    [''],
    ['CATATAN PENTING:'],
    ['- Hapus baris contoh (baris 2 & 3) sebelum mengimpor.'],
    ['- Kolom bertanda (*) adalah kolom wajib.'],
    ['- NIK harus tepat 16 digit. Kosongkan jika tidak tersedia.'],
    ['- Nomor telepon: format 08xxx atau +628xxx (8–13 digit setelah awalan).'],
    ['- Limit Kredit: isi 0 atau kosongkan jika pelanggan tidak memiliki fasilitas kredit.'],
    ['- Duplikat nama pelanggan diperbolehkan, tetapi NIK harus unik jika diisi.'],
    ['- File maksimal 5000 baris.'],
  ]

  const wsInstr = XLSX.utils.aoa_to_sheet(instructionRows)
  wsInstr['!cols'] = [{ wch: 20 }, { wch: 55 }, { wch: 10 }, { wch: 30 }]

  // Style title cell
  if (wsInstr['A1']) {
    wsInstr['A1'].s = {
      font: { bold: true, sz: 13, color: { rgb: '15803D' } },
    }
  }

  // Style column header row (row index 2 = Excel row 3)
  ;['A3', 'B3', 'C3', 'D3'].forEach((ref) => {
    if (!wsInstr[ref]) return
    wsInstr[ref].s = {
      font: { bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: '374151' } },
    }
  })

  XLSX.utils.book_append_sheet(wb, wsInstr, 'Panduan')

  downloadWorkbook(wb, 'Template_Import_Pelanggan.xlsx')
}

// ---------------------------------------------------------------------------
// 2. Export existing customers to Excel
// ---------------------------------------------------------------------------

/**
 * Export an array of customer rows to a downloadable Excel file.
 */
export function exportCustomersToExcel(customers: CustomerRow[]): void {
  const rows = customers.map((c) => ({
    nik: c.nik ?? '',
    name: c.name,
    phone: c.phone ?? '',
    email: c.email ?? '',
    address: c.address ?? '',
    village: c.village ?? '',
    district: c.district ?? '',
    regency: c.regency ?? '',
    creditLimit: c.creditLimit ?? 0,
    totalPurchases: c.totalPurchases ?? 0,
    totalDebt: c.totalDebt ?? 0,
    isActive: c.isActive !== false ? 'Aktif' : 'Nonaktif',
    createdAt: c.createdAt ?? '',
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Daftar Pelanggan',
    headers: EXPORT_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Pelanggan', value: customers.length },
      {
        label: 'Pelanggan Aktif',
        value: customers.filter((c) => c.isActive !== false).length,
      },
      {
        label: 'Pelanggan Memiliki Kredit',
        value: customers.filter((c) => (c.creditLimit ?? 0) > 0).length,
      },
      {
        label: 'Total Piutang',
        value: customers
          .reduce((sum, c) => sum + (c.totalDebt ?? 0), 0)
          .toLocaleString('id-ID'),
      },
    ],
  })

  const timestamp = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '')

  downloadWorkbook(wb, `Pelanggan_Export_${timestamp}.xlsx`)
}

// ---------------------------------------------------------------------------
// 3. Parse and validate an uploaded customer Excel file
// ---------------------------------------------------------------------------

/** Map raw Excel header variants → canonical field names */
const COLUMN_MAP: Record<string, keyof CustomerImportRow | 'skip'> = {
  'nik (16 digit)':     'nik',
  nik:                  'nik',
  'nama pelanggan *':   'name',
  'nama pelanggan':     'name',
  nama:                 'name',
  'no. telepon':        'phone',
  'no telepon':         'phone',
  telepon:              'phone',
  hp:                   'phone',
  'no. hp':             'phone',
  email:                'email',
  alamat:               'address',
  'kelurahan / desa':   'village',
  'kelurahan/desa':     'village',
  kelurahan:            'village',
  desa:                 'village',
  kecamatan:            'district',
  'kabupaten / kota':   'regency',
  'kabupaten/kota':     'regency',
  kabupaten:            'regency',
  kota:                 'regency',
  'limit kredit (rp)':  'creditLimit',
  'limit kredit':       'creditLimit',
  'credit limit':       'creditLimit',
  limit:                'creditLimit',
}

const NUMERIC_FIELDS: Array<keyof CustomerImportRow> = ['creditLimit']

function normalizeHeader(raw: string): string {
  return raw.toString().toLowerCase().trim()
}

function parseNumeric(value: unknown): number {
  if (typeof value === 'number') return Math.round(value)
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '').replace(',', '.')
    const parsed = parseFloat(cleaned)
    return isNaN(parsed) ? 0 : Math.round(parsed)
  }
  return 0
}

function validateCustomerRow(
  row: CustomerImportRow,
  rowIndex: number,
): ImportError[] {
  const errors: ImportError[] = []

  // Name is required
  if (!row.name || row.name.trim() === '') {
    errors.push({
      row: rowIndex,
      field: 'name',
      message: 'Nama pelanggan wajib diisi',
    })
  } else if (row.name.length > 100) {
    errors.push({
      row: rowIndex,
      field: 'name',
      message: 'Nama pelanggan maksimal 100 karakter',
    })
  }

  // NIK: if provided, must be exactly 16 digits
  if (row.nik && row.nik.trim() !== '') {
    if (!/^\d{16}$/.test(row.nik.trim())) {
      errors.push({
        row: rowIndex,
        field: 'nik',
        message: 'NIK harus terdiri dari tepat 16 digit angka',
      })
    }
  }

  // Phone: if provided, must match Indonesian format
  if (row.phone && row.phone.trim() !== '') {
    if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(row.phone.trim())) {
      errors.push({
        row: rowIndex,
        field: 'phone',
        message:
          'Nomor telepon tidak valid. Gunakan format 08xxx atau +628xxx',
      })
    }
  }

  // Email: if provided, basic format check
  if (row.email && row.email.trim() !== '') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim())) {
      errors.push({
        row: rowIndex,
        field: 'email',
        message: 'Format email tidak valid',
      })
    }
  }

  // Credit limit: must be non-negative
  if (row.creditLimit !== undefined && row.creditLimit < 0) {
    errors.push({
      row: rowIndex,
      field: 'creditLimit',
      message: 'Limit kredit tidak boleh negatif',
    })
  }

  return errors
}

/**
 * Parse a user-uploaded Excel file and return valid customer rows plus errors.
 *
 * The parser is tolerant of column header variations (case-insensitive,
 * with or without asterisks, Indonesian and English labels).
 *
 * @param file  The File object from an <input type="file"> element.
 * @returns     Object with `valid` parsed rows and `errors` per row.
 */
export async function parseCustomersFromExcel(
  file: File,
): Promise<CustomerParseResult> {
  const rawRows = await parseExcelFile(file)

  const valid: CustomerImportRow[] = []
  const errors: ImportError[] = []

  if (rawRows.length === 0) {
    errors.push({ row: 0, field: 'file', message: 'File tidak memiliki data.' })
    return { valid, errors }
  }

  // Build column mapping from actual headers in the file
  const firstRow = rawRows[0]
  const headerMapping: Record<string, keyof CustomerImportRow | 'skip'> = {}

  for (const rawKey of Object.keys(firstRow)) {
    const normalized = normalizeHeader(rawKey)
    const mapped = COLUMN_MAP[normalized]
    if (mapped) {
      headerMapping[rawKey] = mapped
    }
  }

  // Validate that the required 'name' column is present
  const foundFields = new Set(
    Object.values(headerMapping).filter((v) => v !== 'skip'),
  )

  if (!foundFields.has('name')) {
    errors.push({
      row: 0,
      field: 'name',
      message:
        'Kolom "Nama Pelanggan" tidak ditemukan dalam file. Gunakan template yang disediakan.',
    })
    return { valid, errors }
  }

  // Track duplicate NIKs within the file
  const seenNiks = new Set<string>()

  rawRows.forEach((rawRow, idx) => {
    const excelRow = idx + 2 // 1-based, header = row 1

    // Build typed row from mapping
    const mapped: Partial<CustomerImportRow> = {}

    for (const [rawKey, fieldName] of Object.entries(headerMapping)) {
      if (fieldName === 'skip') continue
      const rawValue = rawRow[rawKey]

      if (NUMERIC_FIELDS.includes(fieldName as keyof CustomerImportRow)) {
        mapped[fieldName as 'creditLimit'] = parseNumeric(rawValue)
      } else {
        mapped[fieldName as keyof Omit<CustomerImportRow, 'creditLimit'>] =
          rawValue !== undefined && rawValue !== null
            ? String(rawValue).trim()
            : ''
      }
    }

    // Default credit limit to 0
    if (mapped.creditLimit === undefined) mapped.creditLimit = 0

    // Skip fully empty rows
    const nameVal = mapped.name
    if (!nameVal || nameVal.trim() === '') return

    const row = mapped as CustomerImportRow

    // Normalize optional empty strings to undefined for cleanliness
    if (row.nik === '') row.nik = undefined
    if (row.phone === '') row.phone = undefined
    if (row.email === '') row.email = undefined
    if (row.address === '') row.address = undefined
    if (row.village === '') row.village = undefined
    if (row.district === '') row.district = undefined
    if (row.regency === '') row.regency = undefined

    // Check for duplicate NIK within the file
    if (row.nik) {
      const nikKey = row.nik.trim()
      if (seenNiks.has(nikKey)) {
        errors.push({
          row: excelRow,
          field: 'nik',
          message: `NIK "${nikKey}" duplikat dalam file`,
        })
        return
      }
      seenNiks.add(nikKey)
    }

    // Validate row
    const rowErrors = validateCustomerRow(row, excelRow)
    if (rowErrors.length > 0) {
      errors.push(...rowErrors)
    } else {
      valid.push(row)
    }
  })

  return { valid, errors }
}
