/**
 * Generic Report Excel Export Functions
 *
 * Provides typed export functions for every report type in the application:
 *  - Sales Report
 *  - Purchases Report
 *  - Stock Report
 *  - Profit / HPP Report
 *  - Receivables (Piutang) Report
 *  - Expiry (Kadaluarsa) Report
 *
 * Each function generates a workbook with:
 *  - A styled header row (green background, bold white text)
 *  - Data rows with alternating styles (handled by buildStyledWorkbook)
 *  - A summary section at the bottom
 *  - Auto-triggered browser download
 */

import * as XLSX from 'xlsx'
import { buildStyledWorkbook, downloadWorkbook } from '@/lib/utils/excel'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatRupiahRaw(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value)
}

function today(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function buildFilename(prefix: string, dateRange?: string): string {
  const ts = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const suffix = dateRange
    ? `_${dateRange.replace(/\s/g, '').replace(/[/\\:*?"<>|]/g, '-')}`
    : `_${ts}`
  return `${prefix}${suffix}.xlsx`
}

/**
 * Add a metadata sheet to an existing workbook with report generation info.
 */
function addMetaSheet(
  wb: XLSX.WorkBook,
  options: {
    reportName: string
    dateRange?: string
    generatedAt?: string
    rowCount: number
  },
): void {
  const { reportName, dateRange, generatedAt, rowCount } = options
  const rows: (string | number)[][] = [
    ['INFORMASI LAPORAN'],
    [''],
    ['Nama Laporan', reportName],
    ['Periode', dateRange ?? 'Semua Data'],
    ['Dicetak Pada', generatedAt ?? today()],
    ['Jumlah Baris Data', rowCount],
    [''],
    ['Dokumen ini digenerate secara otomatis oleh sistem Toko Tani Makmur POS.'],
  ]

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = [{ wch: 22 }, { wch: 45 }]

  if (ws['A1']) {
    ws['A1'].s = {
      font: { bold: true, sz: 13, color: { rgb: '15803D' } },
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Info')
}

// ===========================================================================
// 1. SALES REPORT
// ===========================================================================

export interface SalesReportRow {
  /** Invoice number */
  invoiceNumber: string
  /** Transaction date string */
  transactionDate: string
  /** Cashier / staff name */
  cashierName: string
  /** Customer name (or 'Umum' for walk-in) */
  customerName: string
  /** Payment method */
  paymentMethod: string
  /** Total items in the transaction */
  itemCount: number
  /** Subtotal before discount */
  subtotal: number
  /** Total discount */
  discountTotal: number
  /** Tax amount */
  taxAmount: number
  /** Grand total paid */
  grandTotal: number
  /** Transaction status */
  status: string
  /** Notes / reference */
  notes?: string
}

const SALES_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'No. Nota',          key: 'invoiceNumber',  width: 20 },
  { label: 'Tanggal',           key: 'transactionDate',width: 18 },
  { label: 'Kasir',             key: 'cashierName',    width: 20 },
  { label: 'Pelanggan',         key: 'customerName',   width: 24 },
  { label: 'Metode Bayar',      key: 'paymentMethod',  width: 16 },
  { label: 'Jml Item',          key: 'itemCount',      width: 10, align: 'right' },
  { label: 'Subtotal (Rp)',     key: 'subtotal',       width: 18, align: 'right' },
  { label: 'Diskon (Rp)',       key: 'discountTotal',  width: 16, align: 'right' },
  { label: 'Pajak (Rp)',        key: 'taxAmount',      width: 14, align: 'right' },
  { label: 'Total (Rp)',        key: 'grandTotal',     width: 18, align: 'right' },
  { label: 'Status',            key: 'status',         width: 14 },
  { label: 'Catatan',           key: 'notes',          width: 26 },
]

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer',
  credit: 'Kredit',
  split: 'Campuran',
}

const TRANSACTION_STATUS_LABELS: Record<string, string> = {
  completed: 'Selesai',
  draft: 'Draft',
  cancelled: 'Dibatalkan',
  partial: 'Sebagian',
}

/**
 * Export sales transaction report to Excel.
 *
 * @param data       Array of sales rows to export.
 * @param dateRange  Human-readable date range string, e.g. "1 Jan 2025 – 31 Jan 2025".
 */
export function exportSalesReport(
  data: SalesReportRow[],
  dateRange: string,
): void {
  const totalSubtotal   = data.reduce((s, r) => s + r.subtotal, 0)
  const totalDiscount   = data.reduce((s, r) => s + r.discountTotal, 0)
  const totalTax        = data.reduce((s, r) => s + r.taxAmount, 0)
  const totalGrand      = data.reduce((s, r) => s + r.grandTotal, 0)
  const totalItems      = data.reduce((s, r) => s + r.itemCount, 0)
  const completedCount  = data.filter((r) => r.status === 'completed').length

  const rows = data.map((r) => ({
    invoiceNumber:  r.invoiceNumber,
    transactionDate: r.transactionDate,
    cashierName:    r.cashierName,
    customerName:   r.customerName,
    paymentMethod:  PAYMENT_METHOD_LABELS[r.paymentMethod] ?? r.paymentMethod,
    itemCount:      r.itemCount,
    subtotal:       r.subtotal,
    discountTotal:  r.discountTotal,
    taxAmount:      r.taxAmount,
    grandTotal:     r.grandTotal,
    status:         TRANSACTION_STATUS_LABELS[r.status] ?? r.status,
    notes:          r.notes ?? '',
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Penjualan',
    headers: SALES_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Transaksi',      value: data.length },
      { label: 'Transaksi Selesai',    value: completedCount },
      { label: 'Total Item Terjual',   value: formatNumber(totalItems) },
      { label: 'Total Subtotal',       value: formatRupiahRaw(totalSubtotal) },
      { label: 'Total Diskon',         value: formatRupiahRaw(totalDiscount) },
      { label: 'Total Pajak',          value: formatRupiahRaw(totalTax) },
      { label: 'TOTAL PENDAPATAN',     value: formatRupiahRaw(totalGrand) },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Penjualan',
    dateRange,
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Penjualan', dateRange))
}

// ===========================================================================
// 2. PURCHASES REPORT
// ===========================================================================

export interface PurchasesReportRow {
  /** Purchase Order number */
  poNumber: string
  /** Order date */
  orderDate: string
  /** Received date (GRN date) */
  receivedDate?: string
  /** Supplier name */
  supplierName: string
  /** PO status */
  status: string
  /** Total items ordered */
  itemCount: number
  /** Total quantity ordered */
  totalQtyOrdered: number
  /** Total quantity received */
  totalQtyReceived: number
  /** Total value of the PO */
  totalValue: number
  /** Created by */
  createdBy: string
  /** Notes */
  notes?: string
}

const PURCHASES_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'No. PO',            key: 'poNumber',         width: 20 },
  { label: 'Tgl. Order',        key: 'orderDate',        width: 16 },
  { label: 'Tgl. Terima',       key: 'receivedDate',     width: 16 },
  { label: 'Supplier',          key: 'supplierName',     width: 28 },
  { label: 'Status',            key: 'status',           width: 16 },
  { label: 'Jml Item',          key: 'itemCount',        width: 10, align: 'right' },
  { label: 'Qty Pesan',         key: 'totalQtyOrdered',  width: 12, align: 'right' },
  { label: 'Qty Terima',        key: 'totalQtyReceived', width: 12, align: 'right' },
  { label: 'Total Nilai (Rp)',  key: 'totalValue',       width: 20, align: 'right' },
  { label: 'Dibuat Oleh',       key: 'createdBy',        width: 20 },
  { label: 'Catatan',           key: 'notes',            width: 28 },
]

const PO_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Dikirim',
  partial_received: 'Sebagian Diterima',
  fully_received: 'Sudah Diterima',
  cancelled: 'Dibatalkan',
}

/**
 * Export purchases (purchase orders) report to Excel.
 */
export function exportPurchasesReport(
  data: PurchasesReportRow[],
  dateRange: string,
): void {
  const totalValue        = data.reduce((s, r) => s + r.totalValue, 0)
  const totalQtyOrdered   = data.reduce((s, r) => s + r.totalQtyOrdered, 0)
  const totalQtyReceived  = data.reduce((s, r) => s + r.totalQtyReceived, 0)
  const fullyReceivedCount = data.filter((r) => r.status === 'fully_received').length

  const rows = data.map((r) => ({
    poNumber:         r.poNumber,
    orderDate:        r.orderDate,
    receivedDate:     r.receivedDate ?? '-',
    supplierName:     r.supplierName,
    status:           PO_STATUS_LABELS[r.status] ?? r.status,
    itemCount:        r.itemCount,
    totalQtyOrdered:  r.totalQtyOrdered,
    totalQtyReceived: r.totalQtyReceived,
    totalValue:       r.totalValue,
    createdBy:        r.createdBy,
    notes:            r.notes ?? '',
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Pembelian',
    headers: PURCHASES_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total PO',             value: data.length },
      { label: 'PO Selesai Diterima',  value: fullyReceivedCount },
      { label: 'Total Qty Dipesan',    value: formatNumber(totalQtyOrdered) },
      { label: 'Total Qty Diterima',   value: formatNumber(totalQtyReceived) },
      { label: 'TOTAL NILAI PEMBELIAN',value: formatRupiahRaw(totalValue) },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Pembelian',
    dateRange,
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Pembelian', dateRange))
}

// ===========================================================================
// 3. STOCK REPORT
// ===========================================================================

export interface StockReportRow {
  /** Product code */
  productCode: string
  /** Product name */
  productName: string
  /** Category name */
  categoryName: string
  /** Default unit name */
  unitName: string
  /** Current stock level */
  currentStock: number
  /** Minimum stock threshold */
  minStock: number
  /** Stock status label */
  stockStatus: 'normal' | 'low' | 'out'
  /** Average purchase price (HPP) */
  avgPurchasePrice: number
  /** Selling price */
  sellingPrice: number
  /** Total stock value at purchase price */
  stockValue: number
  /** Number of active batches */
  activeBatchCount: number
  /** Nearest expiry date across active batches */
  nearestExpiry?: string
}

const STOCK_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'Kode Produk',       key: 'productCode',      width: 14 },
  { label: 'Nama Produk',       key: 'productName',      width: 30 },
  { label: 'Kategori',          key: 'categoryName',     width: 18 },
  { label: 'Satuan',            key: 'unitName',         width: 12 },
  { label: 'Stok Saat Ini',     key: 'currentStock',     width: 14, align: 'right' },
  { label: 'Stok Minimum',      key: 'minStock',         width: 14, align: 'right' },
  { label: 'Status Stok',       key: 'stockStatus',      width: 14 },
  { label: 'HPP Rata-rata',     key: 'avgPurchasePrice', width: 16, align: 'right' },
  { label: 'Harga Jual',        key: 'sellingPrice',     width: 16, align: 'right' },
  { label: 'Nilai Stok (Rp)',   key: 'stockValue',       width: 20, align: 'right' },
  { label: 'Jml Batch Aktif',   key: 'activeBatchCount', width: 14, align: 'right' },
  { label: 'Kadaluarsa Terdekat', key: 'nearestExpiry',  width: 20 },
]

const STOCK_STATUS_LABELS: Record<string, string> = {
  normal: 'Normal',
  low:    'Stok Rendah',
  out:    'Habis',
}

/**
 * Export stock / inventory report to Excel.
 */
export function exportStockReport(data: StockReportRow[]): void {
  const totalValue      = data.reduce((s, r) => s + r.stockValue, 0)
  const outOfStockCount = data.filter((r) => r.stockStatus === 'out').length
  const lowStockCount   = data.filter((r) => r.stockStatus === 'low').length
  const totalProducts   = data.length

  const rows = data.map((r) => ({
    productCode:      r.productCode,
    productName:      r.productName,
    categoryName:     r.categoryName,
    unitName:         r.unitName,
    currentStock:     r.currentStock,
    minStock:         r.minStock,
    stockStatus:      STOCK_STATUS_LABELS[r.stockStatus] ?? r.stockStatus,
    avgPurchasePrice: r.avgPurchasePrice,
    sellingPrice:     r.sellingPrice,
    stockValue:       r.stockValue,
    activeBatchCount: r.activeBatchCount,
    nearestExpiry:    r.nearestExpiry ?? '-',
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Stok',
    headers: STOCK_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Produk',         value: totalProducts },
      { label: 'Produk Stok Habis',    value: outOfStockCount },
      { label: 'Produk Stok Rendah',   value: lowStockCount },
      { label: 'TOTAL NILAI STOK',     value: formatRupiahRaw(totalValue) },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Stok Barang',
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Stok'))
}

// ===========================================================================
// 4. PROFIT / HPP REPORT
// ===========================================================================

export interface ProfitReportRow {
  /** Product code */
  productCode: string
  /** Product name */
  productName: string
  /** Category name */
  categoryName: string
  /** Total units sold in the period */
  qtySold: number
  /** Unit name */
  unitName: string
  /** Weighted average HPP (purchase price) */
  avgHpp: number
  /** Average selling price */
  avgSellingPrice: number
  /** Total HPP (cost of goods sold) */
  totalCogs: number
  /** Total revenue */
  totalRevenue: number
  /** Gross profit */
  grossProfit: number
  /** Gross margin percentage */
  marginPercent: number
}

const PROFIT_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'Kode Produk',       key: 'productCode',      width: 14 },
  { label: 'Nama Produk',       key: 'productName',      width: 30 },
  { label: 'Kategori',          key: 'categoryName',     width: 18 },
  { label: 'Qty Terjual',       key: 'qtySold',          width: 12, align: 'right' },
  { label: 'Satuan',            key: 'unitName',         width: 12 },
  { label: 'HPP Rata-rata',     key: 'avgHpp',           width: 16, align: 'right' },
  { label: 'Hrg Jual Rata-rata',key: 'avgSellingPrice',  width: 18, align: 'right' },
  { label: 'Total HPP (Rp)',    key: 'totalCogs',        width: 18, align: 'right' },
  { label: 'Total Pendapatan',  key: 'totalRevenue',     width: 20, align: 'right' },
  { label: 'Laba Kotor (Rp)',   key: 'grossProfit',      width: 18, align: 'right' },
  { label: 'Margin (%)',        key: 'marginPercent',    width: 12, align: 'right' },
]

/**
 * Export profit / HPP analysis report to Excel.
 */
export function exportProfitReport(
  data: ProfitReportRow[],
  dateRange: string,
): void {
  const totalCogs        = data.reduce((s, r) => s + r.totalCogs, 0)
  const totalRevenue     = data.reduce((s, r) => s + r.totalRevenue, 0)
  const totalGrossProfit = data.reduce((s, r) => s + r.grossProfit, 0)
  const totalQtySold     = data.reduce((s, r) => s + r.qtySold, 0)
  const overallMargin    =
    totalRevenue > 0
      ? ((totalGrossProfit / totalRevenue) * 100).toFixed(2)
      : '0.00'

  const rows = data.map((r) => ({
    productCode:     r.productCode,
    productName:     r.productName,
    categoryName:    r.categoryName,
    qtySold:         r.qtySold,
    unitName:        r.unitName,
    avgHpp:          r.avgHpp,
    avgSellingPrice: r.avgSellingPrice,
    totalCogs:       r.totalCogs,
    totalRevenue:    r.totalRevenue,
    grossProfit:     r.grossProfit,
    marginPercent:   `${r.marginPercent.toFixed(2)}%`,
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Laba Rugi',
    headers: PROFIT_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Produk Terjual',   value: data.length },
      { label: 'Total Qty Terjual',      value: formatNumber(totalQtySold) },
      { label: 'Total HPP (COGS)',       value: formatRupiahRaw(totalCogs) },
      { label: 'Total Pendapatan',       value: formatRupiahRaw(totalRevenue) },
      { label: 'TOTAL LABA KOTOR',       value: formatRupiahRaw(totalGrossProfit) },
      { label: 'MARGIN KOTOR',           value: `${overallMargin}%` },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Laba Rugi',
    dateRange,
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Laba_Rugi', dateRange))
}

// ===========================================================================
// 5. RECEIVABLES (PIUTANG) REPORT
// ===========================================================================

export interface ReceivablesReportRow {
  /** Customer NIK (optional) */
  customerNik?: string
  /** Customer name */
  customerName: string
  /** Customer phone */
  customerPhone?: string
  /** Credit limit */
  creditLimit: number
  /** Total outstanding debt */
  totalDebt: number
  /** Total paid so far */
  totalPaid: number
  /** Remaining balance */
  remaining: number
  /** Number of outstanding invoices */
  invoiceCount: number
  /** Oldest unpaid invoice date */
  oldestInvoiceDate?: string
  /** Latest payment date */
  lastPaymentDate?: string
  /** Debt age in days */
  debtAgeDays?: number
  /** Status label */
  status: 'current' | 'overdue_30' | 'overdue_60' | 'overdue_90plus'
}

const RECEIVABLES_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'NIK',                   key: 'customerNik',     width: 20 },
  { label: 'Nama Pelanggan',        key: 'customerName',    width: 28 },
  { label: 'No. Telepon',           key: 'customerPhone',   width: 18 },
  { label: 'Limit Kredit (Rp)',     key: 'creditLimit',     width: 18, align: 'right' },
  { label: 'Total Tagihan (Rp)',    key: 'totalDebt',       width: 20, align: 'right' },
  { label: 'Total Dibayar (Rp)',    key: 'totalPaid',       width: 20, align: 'right' },
  { label: 'Sisa Piutang (Rp)',     key: 'remaining',       width: 20, align: 'right' },
  { label: 'Jml Nota',              key: 'invoiceCount',    width: 10, align: 'right' },
  { label: 'Nota Tertua',           key: 'oldestInvoiceDate', width: 18 },
  { label: 'Bayar Terakhir',        key: 'lastPaymentDate', width: 18 },
  { label: 'Umur Piutang (Hari)',   key: 'debtAgeDays',     width: 18, align: 'right' },
  { label: 'Kategori',              key: 'status',          width: 18 },
]

const RECEIVABLES_STATUS_LABELS: Record<string, string> = {
  current:       'Lancar (< 30 hari)',
  overdue_30:    'Macet 30-60 hari',
  overdue_60:    'Macet 60-90 hari',
  overdue_90plus:'Macet > 90 hari',
}

/**
 * Export accounts receivable (piutang) report to Excel.
 */
export function exportReceivablesReport(data: ReceivablesReportRow[]): void {
  const totalDebt      = data.reduce((s, r) => s + r.totalDebt, 0)
  const totalPaid      = data.reduce((s, r) => s + r.totalPaid, 0)
  const totalRemaining = data.reduce((s, r) => s + r.remaining, 0)
  const overdueCount   = data.filter((r) => r.status !== 'current').length

  const rows = data.map((r) => ({
    customerNik:       r.customerNik ?? '-',
    customerName:      r.customerName,
    customerPhone:     r.customerPhone ?? '-',
    creditLimit:       r.creditLimit,
    totalDebt:         r.totalDebt,
    totalPaid:         r.totalPaid,
    remaining:         r.remaining,
    invoiceCount:      r.invoiceCount,
    oldestInvoiceDate: r.oldestInvoiceDate ?? '-',
    lastPaymentDate:   r.lastPaymentDate ?? '-',
    debtAgeDays:       r.debtAgeDays ?? '-',
    status:            RECEIVABLES_STATUS_LABELS[r.status] ?? r.status,
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Piutang',
    headers: RECEIVABLES_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Pelanggan Berpiutang', value: data.length },
      { label: 'Pelanggan Macet',            value: overdueCount },
      { label: 'Total Tagihan',              value: formatRupiahRaw(totalDebt) },
      { label: 'Total Telah Dibayar',        value: formatRupiahRaw(totalPaid) },
      { label: 'TOTAL SISA PIUTANG',         value: formatRupiahRaw(totalRemaining) },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Piutang Pelanggan',
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Piutang'))
}

// ===========================================================================
// 6. EXPIRY REPORT
// ===========================================================================

export interface ExpiryReportRow {
  /** Product code */
  productCode: string
  /** Product name */
  productName: string
  /** Category name */
  categoryName: string
  /** Batch number */
  batchNumber: string
  /** GRN reference number */
  grnNumber?: string
  /** Received date */
  receivedDate: string
  /** Expiry date */
  expireDate: string
  /** Days until expiry (negative = already expired) */
  daysUntilExpiry: number
  /** Remaining stock in this batch */
  remainingQty: number
  /** Unit name */
  unitName: string
  /** Purchase price of the batch */
  purchasePrice: number
  /** Total value at risk */
  atRiskValue: number
  /** Urgency label */
  urgency: 'expired' | 'critical' | 'warning' | 'notice' | 'safe'
}

const EXPIRY_COLUMNS: Array<{
  label: string
  key: string
  width?: number
  align?: 'left' | 'right' | 'center'
}> = [
  { label: 'Kode Produk',         key: 'productCode',      width: 14 },
  { label: 'Nama Produk',         key: 'productName',      width: 30 },
  { label: 'Kategori',            key: 'categoryName',     width: 18 },
  { label: 'No. Batch',           key: 'batchNumber',      width: 18 },
  { label: 'No. GRN',             key: 'grnNumber',        width: 16 },
  { label: 'Tgl Terima',          key: 'receivedDate',     width: 16 },
  { label: 'Tgl Kadaluarsa',      key: 'expireDate',       width: 16 },
  { label: 'Sisa Hari',           key: 'daysUntilExpiry',  width: 12, align: 'right' },
  { label: 'Sisa Stok',           key: 'remainingQty',     width: 12, align: 'right' },
  { label: 'Satuan',              key: 'unitName',         width: 12 },
  { label: 'Hrg Beli (Rp)',       key: 'purchasePrice',    width: 16, align: 'right' },
  { label: 'Nilai Terancam (Rp)', key: 'atRiskValue',      width: 20, align: 'right' },
  { label: 'Status',              key: 'urgency',          width: 16 },
]

const EXPIRY_URGENCY_LABELS: Record<string, string> = {
  expired:  'KADALUARSA',
  critical: 'Kritis (< 7 hari)',
  warning:  'Peringatan (7-30 hari)',
  notice:   'Perhatian (30-60 hari)',
  safe:     'Aman (> 60 hari)',
}

/**
 * Determine urgency based on days until expiry.
 * Exported for use in UI components.
 */
export function getExpiryUrgency(
  daysUntilExpiry: number,
): ExpiryReportRow['urgency'] {
  if (daysUntilExpiry < 0) return 'expired'
  if (daysUntilExpiry < 7) return 'critical'
  if (daysUntilExpiry <= 30) return 'warning'
  if (daysUntilExpiry <= 60) return 'notice'
  return 'safe'
}

/**
 * Export product expiry / batch expiry report to Excel.
 * Sorted by urgency (expired first, then critical, etc.).
 */
export function exportExpiryReport(data: ExpiryReportRow[]): void {
  const expiredCount  = data.filter((r) => r.urgency === 'expired').length
  const criticalCount = data.filter((r) => r.urgency === 'critical').length
  const warningCount  = data.filter((r) => r.urgency === 'warning').length
  const totalAtRisk   = data
    .filter((r) => r.urgency !== 'safe')
    .reduce((s, r) => s + r.atRiskValue, 0)
  const totalAtRiskQty = data
    .filter((r) => r.urgency !== 'safe')
    .reduce((s, r) => s + r.remainingQty, 0)

  // Sort by urgency priority: expired → critical → warning → notice → safe
  const URGENCY_ORDER: Record<string, number> = {
    expired: 0,
    critical: 1,
    warning: 2,
    notice: 3,
    safe: 4,
  }

  const sorted = [...data].sort(
    (a, b) =>
      (URGENCY_ORDER[a.urgency] ?? 5) - (URGENCY_ORDER[b.urgency] ?? 5) ||
      a.daysUntilExpiry - b.daysUntilExpiry,
  )

  const rows = sorted.map((r) => ({
    productCode:      r.productCode,
    productName:      r.productName,
    categoryName:     r.categoryName,
    batchNumber:      r.batchNumber,
    grnNumber:        r.grnNumber ?? '-',
    receivedDate:     r.receivedDate,
    expireDate:       r.expireDate,
    daysUntilExpiry:  r.daysUntilExpiry,
    remainingQty:     r.remainingQty,
    unitName:         r.unitName,
    purchasePrice:    r.purchasePrice,
    atRiskValue:      r.atRiskValue,
    urgency:          EXPIRY_URGENCY_LABELS[r.urgency] ?? r.urgency,
  }))

  const wb = buildStyledWorkbook({
    sheetName: 'Laporan Kadaluarsa',
    headers: EXPIRY_COLUMNS,
    rows,
    summaryRows: [
      { label: 'Total Batch Dipantau',   value: data.length },
      { label: 'Batch Sudah Kadaluarsa', value: expiredCount },
      { label: 'Batch Kritis (< 7 hr)',  value: criticalCount },
      { label: 'Batch Peringatan (7-30 hr)', value: warningCount },
      { label: 'Qty Berisiko',           value: formatNumber(totalAtRiskQty) },
      { label: 'NILAI STOK BERISIKO',    value: formatRupiahRaw(totalAtRisk) },
    ],
  })

  addMetaSheet(wb, {
    reportName: 'Laporan Stok Kadaluarsa',
    rowCount: data.length,
  })

  downloadWorkbook(wb, buildFilename('Laporan_Kadaluarsa'))
}
