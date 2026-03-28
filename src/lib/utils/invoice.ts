import { format } from 'date-fns'

/**
 * Generate nomor invoice format: TTM-YYYYMMDD-XXXX
 * (Race-condition safe version dilakukan di database via get_next_invoice_number())
 * Ini hanya untuk preview/display sebelum commit
 */
export function generateInvoicePreview(prefix = 'TTM', sequence = 1): string {
  const dateStr = format(new Date(), 'yyyyMMdd')
  const seq = String(sequence).padStart(4, '0')
  return `${prefix}-${dateStr}-${seq}`
}

/**
 * Generate nomor PO: PO-[SUPPLIER_CODE]-YYYYMMDD-XXXX
 */
export function generatePOPreview(supplierCode: string, sequence = 1): string {
  const dateStr = format(new Date(), 'yyyyMMdd')
  const seq = String(sequence).padStart(4, '0')
  return `PO-${supplierCode}-${dateStr}-${seq}`
}

/**
 * Generate nomor GRN: GRN-YYYYMMDD-XXXX
 */
export function generateGRNPreview(sequence = 1): string {
  const dateStr = format(new Date(), 'yyyyMMdd')
  const seq = String(sequence).padStart(4, '0')
  return `GRN-${dateStr}-${seq}`
}

/**
 * Generate batch number untuk produk
 */
export function generateBatchNumber(productCode: string): string {
  const dateStr = format(new Date(), 'yyyyMMddHHmmss')
  return `BATCH-${productCode}-${dateStr}`
}
