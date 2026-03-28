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

export interface POData {
  storeInfo: {
    name: string
    address: string
    phone: string
  }
  poNumber: string
  orderDate: string
  expectedDeliveryDate?: string
  supplier: {
    name: string
    address?: string
    phone?: string
    picName?: string
  }
  items: Array<{
    code?: string
    name: string
    unitName: string
    quantityOrdered: number
    unitPrice: number
    subtotal: number
    notes?: string
  }>
  subtotal: number
  notes?: string
  createdBy: string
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

function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value)
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const PRIMARY = '#16a34a'
const PRIMARY_LIGHT = '#dcfce7'
const GRAY_100 = '#f3f4f6'
const GRAY_200 = '#e5e7eb'
const GRAY_300 = '#d1d5db'
const GRAY_500 = '#6b7280'
const GRAY_600 = '#4b5563'
const GRAY_800 = '#1f2937'
const WHITE = '#ffffff'
const BLACK = '#000000'

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: GRAY_800,
    paddingTop: 32,
    paddingBottom: 48,
    paddingHorizontal: 36,
    backgroundColor: WHITE,
  },

  // ----- Store Header -----
  headerWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },
  storeBlock: {
    flex: 1,
  },
  storeName: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 3,
  },
  storeAddress: {
    fontSize: 8,
    color: GRAY_600,
    marginBottom: 2,
    maxWidth: 220,
  },
  storePhone: {
    fontSize: 8,
    color: GRAY_600,
  },
  docTitleBlock: {
    alignItems: 'flex-end',
  },
  docTitleBadge: {
    backgroundColor: PRIMARY,
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 3,
    marginBottom: 5,
  },
  docTitleText: {
    color: WHITE,
    fontFamily: 'Helvetica-Bold',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  docNumber: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
    textAlign: 'right',
  },
  docStatus: {
    fontSize: 7.5,
    color: GRAY_500,
    textAlign: 'right',
    marginTop: 2,
  },

  // ----- Meta section (PO info + Supplier info side by side) -----
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  metaBox: {
    flex: 1,
    backgroundColor: GRAY_100,
    borderRadius: 4,
    padding: 9,
    borderLeftWidth: 3,
    borderLeftColor: PRIMARY,
  },
  metaBoxTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_300,
    paddingBottom: 3,
  },
  metaLine: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  metaLabel: {
    width: 80,
    fontSize: 8,
    color: GRAY_600,
  },
  metaValue: {
    flex: 1,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
  },

  // ----- Items Table -----
  tableWrapper: {
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: PRIMARY,
    paddingVertical: 6,
    paddingHorizontal: 5,
    borderRadius: 3,
    marginBottom: 1,
  },
  tableHeaderCell: {
    color: WHITE,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_200,
    minHeight: 20,
  },
  tableRowEven: {
    backgroundColor: GRAY_100,
  },
  tableRowOdd: {
    backgroundColor: WHITE,
  },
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
  tableCellMuted: {
    fontSize: 7,
    color: GRAY_500,
    marginTop: 1,
  },

  // column widths (must sum to 100%)
  colNo: { width: '4%' },
  colCode: { width: '10%' },
  colName: { width: '30%' },
  colQty: { width: '9%' },
  colUnit: { width: '10%' },
  colPrice: { width: '18%' },
  colSubtotal: { width: '19%' },

  // ----- Totals -----
  totalsWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 16,
  },
  totalsBox: {
    width: '42%',
    borderWidth: 1,
    borderColor: GRAY_200,
    borderRadius: 4,
    overflow: 'hidden',
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_200,
  },
  totalsLabel: {
    fontSize: 8,
    color: GRAY_600,
  },
  totalsValue: {
    fontSize: 8,
    color: GRAY_800,
    textAlign: 'right',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 8,
    backgroundColor: PRIMARY,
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

  // ----- Notes -----
  notesBox: {
    backgroundColor: PRIMARY_LIGHT,
    borderRadius: 4,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: PRIMARY,
    marginBottom: 20,
  },
  notesTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 8,
    color: GRAY_800,
    lineHeight: 1.4,
  },

  // ----- Signature section -----
  signatureSection: {
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: GRAY_200,
    paddingTop: 14,
  },
  signatureSectionTitle: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
    textAlign: 'center',
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  signatureBlock: {
    alignItems: 'center',
    width: '30%',
  },
  signatureRole: {
    fontSize: 8,
    color: GRAY_600,
    marginBottom: 4,
    textAlign: 'center',
  },
  signatureBox: {
    width: '100%',
    height: 56,
    borderWidth: 1,
    borderColor: GRAY_300,
    borderRadius: 3,
    marginBottom: 4,
    backgroundColor: GRAY_100,
  },
  signatureName: {
    borderBottomWidth: 1,
    borderBottomColor: BLACK,
    width: '100%',
    marginBottom: 3,
    paddingBottom: 2,
  },
  signatureNameText: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
    textAlign: 'center',
  },
  signatureDateText: {
    fontSize: 7,
    color: GRAY_500,
    textAlign: 'center',
  },

  // ----- Footer / Page number -----
  pageNumber: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 7,
    color: GRAY_500,
  },
  footerLine: {
    position: 'absolute',
    bottom: 30,
    left: 36,
    right: 36,
    borderTopWidth: 0.5,
    borderTopColor: GRAY_300,
  },
})

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StoreHeader({ data }: { data: POData }) {
  return (
    <View style={styles.headerWrapper}>
      {/* Left — store info */}
      <View style={styles.storeBlock}>
        <Text style={styles.storeName}>{data.storeInfo.name}</Text>
        <Text style={styles.storeAddress}>{data.storeInfo.address}</Text>
        <Text style={styles.storePhone}>Telp: {data.storeInfo.phone}</Text>
      </View>

      {/* Right — document badge */}
      <View style={styles.docTitleBlock}>
        <View style={styles.docTitleBadge}>
          <Text style={styles.docTitleText}>Purchase Order</Text>
        </View>
        <Text style={styles.docNumber}>{data.poNumber}</Text>
        <Text style={styles.docStatus}>Dokumen Pembelian Resmi</Text>
      </View>
    </View>
  )
}

function MetaSection({ data }: { data: POData }) {
  return (
    <View style={styles.metaRow}>
      {/* PO info */}
      <View style={styles.metaBox}>
        <Text style={styles.metaBoxTitle}>Informasi Purchase Order</Text>

        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>No. PO</Text>
          <Text style={styles.metaValue}>: {data.poNumber}</Text>
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Tgl. Order</Text>
          <Text style={styles.metaValue}>: {data.orderDate}</Text>
        </View>
        {data.expectedDeliveryDate && (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Tgl. Kirim</Text>
            <Text style={styles.metaValue}>: {data.expectedDeliveryDate}</Text>
          </View>
        )}
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Dibuat Oleh</Text>
          <Text style={styles.metaValue}>: {data.createdBy}</Text>
        </View>
      </View>

      {/* Supplier info */}
      <View style={styles.metaBox}>
        <Text style={styles.metaBoxTitle}>Informasi Supplier</Text>

        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Nama Supplier</Text>
          <Text style={styles.metaValue}>: {data.supplier.name}</Text>
        </View>
        {data.supplier.picName && (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Nama PIC</Text>
            <Text style={styles.metaValue}>: {data.supplier.picName}</Text>
          </View>
        )}
        {data.supplier.phone && (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Telepon</Text>
            <Text style={styles.metaValue}>: {data.supplier.phone}</Text>
          </View>
        )}
        {data.supplier.address && (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Alamat</Text>
            <Text style={styles.metaValue}>: {data.supplier.address}</Text>
          </View>
        )}
      </View>
    </View>
  )
}

function ItemsTable({ items }: { items: POData['items'] }) {
  return (
    <View style={styles.tableWrapper}>
      {/* Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderCell, styles.colNo]}>#</Text>
        <Text style={[styles.tableHeaderCell, styles.colCode]}>Kode</Text>
        <Text
          style={[
            styles.tableHeaderCell,
            styles.colName,
            { textAlign: 'left' },
          ]}
        >
          Nama Produk
        </Text>
        <Text style={[styles.tableHeaderCell, styles.colQty]}>Qty</Text>
        <Text style={[styles.tableHeaderCell, styles.colUnit]}>Satuan</Text>
        <Text style={[styles.tableHeaderCell, styles.colPrice]}>
          Harga Satuan
        </Text>
        <Text style={[styles.tableHeaderCell, styles.colSubtotal]}>
          Subtotal
        </Text>
      </View>

      {/* Data rows */}
      {items.map((item, idx) => (
        <View
          key={idx}
          style={[
            styles.tableRow,
            idx % 2 === 0 ? styles.tableRowOdd : styles.tableRowEven,
          ]}
        >
          <Text
            style={[styles.tableCell, styles.colNo, styles.tableCellCenter]}
          >
            {idx + 1}
          </Text>
          <Text
            style={[styles.tableCell, styles.colCode, styles.tableCellCenter]}
          >
            {item.code ?? '-'}
          </Text>
          <View style={styles.colName}>
            <Text style={styles.tableCell}>{item.name}</Text>
            {item.notes && (
              <Text style={styles.tableCellMuted}>{item.notes}</Text>
            )}
          </View>
          <Text
            style={[styles.tableCell, styles.colQty, styles.tableCellCenter]}
          >
            {formatNumber(item.quantityOrdered)}
          </Text>
          <Text
            style={[styles.tableCell, styles.colUnit, styles.tableCellCenter]}
          >
            {item.unitName}
          </Text>
          <Text
            style={[styles.tableCell, styles.colPrice, styles.tableCellRight]}
          >
            {formatRupiah(item.unitPrice)}
          </Text>
          <Text
            style={[
              styles.tableCell,
              styles.colSubtotal,
              styles.tableCellRight,
            ]}
          >
            {formatRupiah(item.subtotal)}
          </Text>
        </View>
      ))}
    </View>
  )
}

function TotalsSectionFull({
  items,
  subtotal,
}: {
  items: POData['items']
  subtotal: number
}) {
  const totalQty = items.reduce((sum, item) => sum + item.quantityOrdered, 0)

  return (
    <View style={styles.totalsWrapper}>
      <View style={styles.totalsBox}>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Total Jenis Barang</Text>
          <Text style={styles.totalsValue}>{items.length} item</Text>
        </View>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Total Qty</Text>
          <Text style={styles.totalsValue}>{formatNumber(totalQty)}</Text>
        </View>
        <View style={styles.grandTotalRow}>
          <Text style={styles.grandTotalLabel}>TOTAL ORDER</Text>
          <Text style={styles.grandTotalValue}>{formatRupiah(subtotal)}</Text>
        </View>
      </View>
    </View>
  )
}

function NotesSection({ notes }: { notes?: string }) {
  if (!notes) return null

  return (
    <View style={styles.notesBox}>
      <Text style={styles.notesTitle}>Catatan</Text>
      <Text style={styles.notesText}>{notes}</Text>
    </View>
  )
}

function SignatureSection({ createdBy }: { createdBy: string }) {
  const signatories = [
    { role: 'Dibuat Oleh', name: createdBy },
    { role: 'Disetujui Oleh', name: '' },
    { role: 'Diterima Oleh\n(Supplier)', name: '' },
  ]

  return (
    <View style={styles.signatureSection}>
      <Text style={styles.signatureSectionTitle}>Persetujuan & Penerimaan</Text>
      <View style={styles.signatureRow}>
        {signatories.map((sig, idx) => (
          <View key={idx} style={styles.signatureBlock}>
            <Text style={styles.signatureRole}>{sig.role}</Text>
            {/* Signature area */}
            <View style={styles.signatureBox} />
            {/* Name line */}
            <View style={styles.signatureName}>
              <Text style={styles.signatureNameText}>
                {sig.name || '(________________)'}
              </Text>
            </View>
            <Text style={styles.signatureDateText}>Tanggal: ___________</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// Main exported component
// ---------------------------------------------------------------------------

export function POTemplate({ data }: { data: POData }) {
  return (
    <Document
      title={`Purchase Order - ${data.poNumber}`}
      author={data.storeInfo.name}
      subject="Purchase Order"
    >
      <Page size="A4" style={styles.page}>
        {/* Store header + Document badge */}
        <StoreHeader data={data} />

        {/* PO meta + Supplier info */}
        <MetaSection data={data} />

        {/* Items table */}
        <ItemsTable items={data.items} />

        {/* Totals */}
        <TotalsSectionFull items={data.items} subtotal={data.subtotal} />

        {/* Notes (optional) */}
        <NotesSection notes={data.notes} />

        {/* Signature section */}
        <SignatureSection createdBy={data.createdBy} />

        {/* Footer line */}
        <View style={styles.footerLine} fixed />

        {/* Page number */}
        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `${data.storeInfo.name}  •  ${data.poNumber}  •  Hal. ${pageNumber} / ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  )
}
