import * as XLSX from 'xlsx'

/**
 * Download a blank Excel template with given headers.
 * The first row will contain the header labels.
 */
export function downloadExcelTemplate(headers: string[], filename: string): void {
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([headers])

  // Style header row (SheetJS community edition supports cell metadata)
  const colCount = headers.length
  for (let c = 0; c < colCount; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c })
    if (!ws[cellRef]) continue
    ws[cellRef].s = {
      font: { bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: '16A34A' } },
      alignment: { horizontal: 'center' },
    }
  }

  // Set column widths based on header length (min 12, max 30)
  ws['!cols'] = headers.map((h) => ({
    wch: Math.min(30, Math.max(12, h.length + 4)),
  }))

  XLSX.utils.book_append_sheet(wb, ws, 'Template')
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
}

/**
 * Parse an Excel / CSV file uploaded by the user.
 * Returns an array of plain objects keyed by the first-row headers.
 */
export async function parseExcelFile(
  file: File,
): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = e.target?.result
        if (!data) {
          reject(new Error('File kosong atau tidak dapat dibaca.'))
          return
        }

        const wb = XLSX.read(data, { type: 'binary', cellDates: true })
        const firstSheet = wb.SheetNames[0]
        if (!firstSheet) {
          reject(new Error('Workbook tidak memiliki sheet.'))
          return
        }

        const ws = wb.Sheets[firstSheet]
        // header: true → use first row as keys
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
          header: undefined, // use first row as header
          defval: '',        // default value for empty cells
          raw: false,        // return formatted strings for dates etc.
        })
        resolve(rows)
      } catch (err) {
        reject(
          new Error(
            `Gagal memparse file Excel: ${err instanceof Error ? err.message : String(err)}`,
          ),
        )
      }
    }

    reader.onerror = () => {
      reject(new Error('Gagal membaca file.'))
    }

    reader.readAsBinaryString(file)
  })
}

/**
 * Convert an array of plain objects into a WorkBook.
 * The first row will contain the object keys as headers.
 */
export function arrayToWorkbook(
  data: Record<string, unknown>[],
  sheetName = 'Sheet1',
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(data)

  // Auto-size columns
  if (data.length > 0) {
    const keys = Object.keys(data[0])
    ws['!cols'] = keys.map((key) => {
      const maxContentLen = data.reduce((max, row) => {
        const val = String(row[key] ?? '')
        return Math.max(max, val.length)
      }, key.length)
      return { wch: Math.min(40, Math.max(10, maxContentLen + 2)) }
    })
  }

  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  return wb
}

/**
 * Trigger a browser download of a WorkBook as an .xlsx file.
 */
export function downloadWorkbook(wb: XLSX.WorkBook, filename: string): void {
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
}

/**
 * Build a WorkBook with a styled header row (green background, bold white text)
 * followed by data rows, and an optional summary section.
 */
export function buildStyledWorkbook(options: {
  sheetName?: string
  headers: Array<{ label: string; key: string; width?: number }>
  rows: Array<Record<string, string | number | null | undefined>>
  summaryRows?: Array<{ label: string; value: string | number }>
}): XLSX.WorkBook {
  const { sheetName = 'Data', headers, rows, summaryRows } = options

  const wb = XLSX.utils.book_new()

  // Build AOA (array of arrays) for full control
  const aoa: (string | number | null | undefined)[][] = []

  // Header row
  aoa.push(headers.map((h) => h.label))

  // Data rows
  for (const row of rows) {
    aoa.push(headers.map((h) => row[h.key] ?? ''))
  }

  // Blank separator + summary rows
  if (summaryRows && summaryRows.length > 0) {
    aoa.push([]) // blank row
    for (const s of summaryRows) {
      const emptyCols = Math.max(0, headers.length - 2)
      aoa.push([...Array(emptyCols).fill(''), s.label, s.value])
    }
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa)

  // Column widths
  ws['!cols'] = headers.map((h) => ({
    wch: h.width ?? Math.min(30, Math.max(12, h.label.length + 4)),
  }))

  // Apply header cell styles (requires xlsx-style or compatible; SheetJS CE stores .s but
  // most renderers respect it when using writeFile with bookType 'xlsx')
  for (let c = 0; c < headers.length; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c })
    if (!ws[cellRef]) continue
    ws[cellRef].s = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
      fill: { patternType: 'solid', fgColor: { rgb: '16A34A' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: {
        bottom: { style: 'thin', color: { rgb: '000000' } },
      },
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  return wb
}
