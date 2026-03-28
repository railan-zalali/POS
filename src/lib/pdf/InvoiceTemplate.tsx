import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface InvoiceData {
  storeInfo: {
    name: string
    address: string
    phone: string
  }
  invoiceNumber: string
  invoiceDate: string
  cashierName: string
  customerName?: string
  items: Array<{
    name: string
    unitName: string
    quantity: number
    unitPrice: number
    discountAmount: number
    subtotal: number
  }>
  subtotal: number
  discountTotal: number
  taxAmount: number
  grandTotal: number
  paymentMethod: string
  cashPaid?: number
  change?: number
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai',
  transfer: 'Transfer Bank',
  credit: 'Kredit / Piutang',
  split: 'Pembayaran Campuran',
}

function getPaymentLabel(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const PRIMARY = '#16a34a'
const PRIMARY_LIGHT = '#dcfce7'
const GRAY_100 = '#f3f4f6'
const GRAY_300 = '#d1d5db'
const GRAY_600 = '#4b5563'
const GRAY_800 = '#1f2937'
const WHITE = '#ffffff'

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: GRAY_800,
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 32,
    backgroundColor: WHITE,
  },

  // ----- Store Header -----
  storeHeader: {
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },
  storeName: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    marginBottom: 3,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  storeAddress: {
    fontSize: 8,
    color: GRAY_600,
    textAlign: 'center',
    marginBottom: 2,
  },
  storePhone: {
    fontSize: 8,
    color: GRAY_600,
    textAlign: 'center',
  },

  // ----- Invoice Title Banner -----
  titleBanner: {
    backgroundColor: PRIMARY,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 3,
    marginBottom: 12,
    alignItems: 'center',
  },
  titleText: {
    color: WHITE,
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // ----- Info Row (Invoice meta + Customer) -----
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  infoBox: {
    flex: 1,
    backgroundColor: GRAY_100,
    borderRadius: 4,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: PRIMARY,
  },
  infoBoxTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  infoLine: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  infoLabel: {
    width: 72,
    fontSize: 8,
    color: GRAY_600,
  },
  infoValue: {
    flex: 1,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
  },

  // ----- Items Table -----
  tableWrapper: {
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: PRIMARY,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 3,
    marginBottom: 1,
  },
  tableHeaderCell: {
    color: WHITE,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_300,
  },
  tableRowEven: {
    backgroundColor: GRAY_100,
  },

  // column widths
  colNo: { width: '5%' },
  colName: { width: '33%' },
  colQty: { width: '8%' },
  colUnit: { width: '10%' },
  colPrice: { width: '16%' },
  colDisc: { width: '13%' },
  colSubtotal: { width: '15%' },

  tableCell: {
    fontSize: 8,
    color: GRAY_800,
  },
  tableCellRight: {
    fontSize: 8,
    color: GRAY_800,
    textAlign: 'right',
  },
  tableCellCenter: {
    fontSize: 8,
    color: GRAY_800,
    textAlign: 'center',
  },

  // ----- Summary -----
  summaryWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  summaryBox: {
    width: '45%',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_300,
  },
  summaryLabel: {
    fontSize: 8,
    color: GRAY_600,
  },
  summaryValue: {
    fontSize: 8,
    color: GRAY_800,
    textAlign: 'right',
  },
  summaryDiscountValue: {
    fontSize: 8,
    color: '#dc2626',
    textAlign: 'right',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 4,
    backgroundColor: PRIMARY,
    borderRadius: 3,
    marginTop: 2,
  },
  grandTotalLabel: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: WHITE,
  },
  grandTotalValue: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: WHITE,
    textAlign: 'right',
  },

  // ----- Payment section -----
  paymentBox: {
    backgroundColor: PRIMARY_LIGHT,
    borderRadius: 4,
    padding: 8,
    borderWidth: 1,
    borderColor: PRIMARY,
    marginBottom: 14,
  },
  paymentTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  paymentRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  paymentLabel: {
    width: 100,
    fontSize: 8,
    color: GRAY_600,
  },
  paymentValue: {
    flex: 1,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
  },
  changeValue: {
    flex: 1,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
  },

  // ----- Footer -----
  footer: {
    borderTopWidth: 1.5,
    borderTopColor: PRIMARY,
    paddingTop: 8,
    alignItems: 'center',
  },
  footerThankYou: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    marginBottom: 3,
  },
  footerSub: {
    fontSize: 7.5,
    color: GRAY_600,
    marginBottom: 8,
    textAlign: 'center',
  },
  footerCashierBlock: {
    alignItems: 'center',
    marginTop: 4,
  },
  footerCashierLine: {
    width: 110,
    borderBottomWidth: 1,
    borderBottomColor: GRAY_300,
    marginBottom: 3,
  },
  footerCashierLabel: {
    fontSize: 7.5,
    color: GRAY_600,
  },
  footerCashierName: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
    marginTop: 2,
  },

  // ----- Page number -----
  pageNumber: {
    position: 'absolute',
    bottom: 14,
    right: 32,
    fontSize: 7,
    color: GRAY_600,
  },
})

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StoreHeader({ info }: { info: InvoiceData['storeInfo'] }) {
  return (
    <View style={styles.storeHeader}>
      <Text style={styles.storeName}>{info.name}</Text>
      <Text style={styles.storeAddress}>{info.address}</Text>
      <Text style={styles.storePhone}>Telp: {info.phone}</Text>
    </View>
  )
}

function InvoiceMeta({
  invoiceNumber,
  invoiceDate,
  cashierName,
}: {
  invoiceNumber: string
  invoiceDate: string
  cashierName: string
}) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoBoxTitle}>Detail Nota</Text>
      <View style={styles.infoLine}>
        <Text style={styles.infoLabel}>No. Nota</Text>
        <Text style={styles.infoValue}>: {invoiceNumber}</Text>
      </View>
      <View style={styles.infoLine}>
        <Text style={styles.infoLabel}>Tanggal</Text>
        <Text style={styles.infoValue}>: {invoiceDate}</Text>
      </View>
      <View style={styles.infoLine}>
        <Text style={styles.infoLabel}>Kasir</Text>
        <Text style={styles.infoValue}>: {cashierName}</Text>
      </View>
    </View>
  )
}

function CustomerMeta({ customerName }: { customerName?: string }) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoBoxTitle}>Pelanggan</Text>
      <View style={styles.infoLine}>
        <Text style={styles.infoLabel}>Nama</Text>
        <Text style={styles.infoValue}>
          : {customerName ?? 'Umum / Walk-in'}
        </Text>
      </View>
    </View>
  )
}

function ItemsTable({ items }: { items: InvoiceData['items'] }) {
  return (
    <View style={styles.tableWrapper}>
      {/* Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderCell, styles.colNo]}>#</Text>
        <Text style={[styles.tableHeaderCell, styles.colName, { textAlign: 'left' }]}>
          Nama Produk
        </Text>
        <Text style={[styles.tableHeaderCell, styles.colQty]}>Qty</Text>
        <Text style={[styles.tableHeaderCell, styles.colUnit]}>Satuan</Text>
        <Text style={[styles.tableHeaderCell, styles.colPrice]}>Harga Satuan</Text>
        <Text style={[styles.tableHeaderCell, styles.colDisc]}>Diskon</Text>
        <Text style={[styles.tableHeaderCell, styles.colSubtotal]}>Subtotal</Text>
      </View>

      {/* Data rows */}
      {items.map((item, idx) => (
        <View
          key={idx}
          style={[styles.tableRow, idx % 2 !== 0 ? styles.tableRowEven : {}]}
        >
          <Text style={[styles.tableCell, styles.colNo, styles.tableCellCenter]}>
            {idx + 1}
          </Text>
          <Text style={[styles.tableCell, styles.colName]}>{item.name}</Text>
          <Text style={[styles.tableCell, styles.colQty, styles.tableCellCenter]}>
            {item.quantity}
          </Text>
          <Text style={[styles.tableCell, styles.colUnit, styles.tableCellCenter]}>
            {item.unitName}
          </Text>
          <Text style={[styles.tableCell, styles.colPrice, styles.tableCellRight]}>
            {formatRupiah(item.unitPrice)}
          </Text>
          <Text style={[styles.tableCell, styles.colDisc, styles.tableCellRight]}>
            {item.discountAmount > 0 ? formatRupiah(item.discountAmount) : '-'}
          </Text>
          <Text style={[styles.tableCell, styles.colSubtotal, styles.tableCellRight]}>
            {formatRupiah(item.subtotal)}
          </Text>
        </View>
      ))}
    </View>
  )
}

function Summary({
  subtotal,
  discountTotal,
  taxAmount,
  grandTotal,
}: Pick<InvoiceData, 'subtotal' | 'discountTotal' | 'taxAmount' | 'grandTotal'>) {
  return (
    <View style={styles.summaryWrapper}>
      <View style={styles.summaryBox}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>{formatRupiah(subtotal)}</Text>
        </View>
        {discountTotal > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Diskon</Text>
            <Text style={styles.summaryDiscountValue}>
              - {formatRupiah(discountTotal)}
            </Text>
          </View>
        )}
        {taxAmount > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Pajak</Text>
            <Text style={styles.summaryValue}>{formatRupiah(taxAmount)}</Text>
          </View>
        )}
        <View style={styles.grandTotalRow}>
          <Text style={styles.grandTotalLabel}>TOTAL</Text>
          <Text style={styles.grandTotalValue}>{formatRupiah(grandTotal)}</Text>
        </View>
      </View>
    </View>
  )
}

function PaymentInfo({
  paymentMethod,
  grandTotal,
  cashPaid,
  change,
}: Pick<InvoiceData, 'paymentMethod' | 'grandTotal' | 'cashPaid' | 'change'>) {
  return (
    <View style={styles.paymentBox}>
      <Text style={styles.paymentTitle}>Informasi Pembayaran</Text>
      <View style={styles.paymentRow}>
        <Text style={styles.paymentLabel}>Metode Pembayaran</Text>
        <Text style={styles.paymentValue}>
          : {getPaymentLabel(paymentMethod)}
        </Text>
      </View>
      <View style={styles.paymentRow}>
        <Text style={styles.paymentLabel}>Total Tagihan</Text>
        <Text style={styles.paymentValue}>: {formatRupiah(grandTotal)}</Text>
      </View>
      {cashPaid !== undefined && cashPaid > 0 && (
        <View style={styles.paymentRow}>
          <Text style={styles.paymentLabel}>Uang Diterima</Text>
          <Text style={styles.paymentValue}>: {formatRupiah(cashPaid)}</Text>
        </View>
      )}
      {change !== undefined && change >= 0 && (
        <View style={styles.paymentRow}>
          <Text style={styles.paymentLabel}>Kembalian</Text>
          <Text style={styles.changeValue}>: {formatRupiah(change)}</Text>
        </View>
      )}
    </View>
  )
}

function Footer({ cashierName }: { cashierName: string }) {
  return (
    <View style={styles.footer}>
      <Text style={styles.footerThankYou}>Terima Kasih!</Text>
      <Text style={styles.footerSub}>
        Barang yang sudah dibeli tidak dapat dikembalikan.{'\n'}
        Simpan struk ini sebagai bukti pembayaran yang sah.
      </Text>
      <View style={styles.footerCashierBlock}>
        <Text style={styles.footerCashierLabel}>Dilayani oleh:</Text>
        <View style={styles.footerCashierLine} />
        <Text style={styles.footerCashierName}>{cashierName}</Text>
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function InvoiceTemplate({ data }: { data: InvoiceData }) {
  return (
    <Document
      title={`Nota - ${data.invoiceNumber}`}
      author={data.storeInfo.name}
      subject="Invoice / Nota Penjualan"
    >
      <Page size="A4" style={styles.page}>
        {/* Store header */}
        <StoreHeader info={data.storeInfo} />

        {/* Title banner */}
        <View style={styles.titleBanner}>
          <Text style={styles.titleText}>Nota Penjualan</Text>
        </View>

        {/* Invoice meta + Customer */}
        <View style={styles.infoRow}>
          <InvoiceMeta
            invoiceNumber={data.invoiceNumber}
            invoiceDate={data.invoiceDate}
            cashierName={data.cashierName}
          />
          <CustomerMeta customerName={data.customerName} />
        </View>

        {/* Items */}
        <ItemsTable items={data.items} />

        {/* Summary totals */}
        <Summary
          subtotal={data.subtotal}
          discountTotal={data.discountTotal}
          taxAmount={data.taxAmount}
          grandTotal={data.grandTotal}
        />

        {/* Payment */}
        <PaymentInfo
          paymentMethod={data.paymentMethod}
          grandTotal={data.grandTotal}
          cashPaid={data.cashPaid}
          change={data.change}
        />

        {/* Footer */}
        <Footer cashierName={data.cashierName} />

        {/* Page number */}
        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} / ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  )
}
