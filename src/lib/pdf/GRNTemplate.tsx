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

export interface GRNData {
  storeInfo: {
    name: string
    address: string
    phone: string
  }
  grnNumber: string
  receivedDate: string
  poNumber?: string
  supplier: {
    name: string
  }
  items: Array<{
    name: string
    unitName: string
    quantityOrdered?: number
    quantityReceived: number
    batchNumber?: string
    expireDate?: string
    unitPrice: number
    subtotal: number
    notes?: string
  }>
  totalAmount: number
  notes?: string
  receivedBy: string
  status: 'partial' | 'complete'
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

// ---------------------------------------------------------------------------
// Design tokens
// ---------------------------------------------------------------------------

const PRIMARY       = '#16a34a'
const PRIMARY_DARK  = '#15803d'
const PRIMARY_LIGHT = '#dcfce7'
const AMBER         = '#d97706'
const AMBER_LIGHT   = '#fef3c7'
const GRAY_50       = '#f9fafb'
const GRAY_100      = '#f3f4f6'
const GRAY_300      = '#d1d5db'
const GRAY_500      = '#6b7280'
const GRAY_600      = '#4b5563'
const GRAY_800      = '#1f2937'
const WHITE         = '#ffffff'
const RED_100       = '#fee2e2'
const RED_600       = '#dc2626'

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: GRAY_800,
    paddingTop: 28,
    paddingBottom: 40,
    paddingHorizontal: 32,
    backgroundColor: WHITE,
  },

  // ----- Store header -----
  storeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },
  storeLeft: {
    flex: 1,
  },
  storeName: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  storeAddress: {
    fontSize: 8,
    color: GRAY_600,
    marginBottom: 1,
    maxWidth: 260,
  },
  storePhone: {
    fontSize: 8,
    color: GRAY_600,
  },
  docBadgeBlock: {
    alignItems: 'flex-end',
  },
  docTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  docNumber: {
    fontSize: 9,
    color: GRAY_600,
    textAlign: 'right',
    marginBottom: 6,
  },

  // ----- Status badge -----
  statusBadgeComplete: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: PRIMARY_LIGHT,
    borderWidth: 1,
    borderColor: PRIMARY,
  },
  statusBadgePartial: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: AMBER_LIGHT,
    borderWidth: 1,
    borderColor: AMBER,
  },
  statusTextComplete: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: PRIMARY_DARK,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusTextPartial: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: AMBER,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // ----- Meta section (GRN info + Supplier) -----
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metaBox: {
    flex: 1,
    backgroundColor: GRAY_50,
    borderRadius: 4,
    padding: 8,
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
  },
  metaLine: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  metaLabel: {
    width: 90,
    fontSize: 8,
    color: GRAY_500,
  },
  metaValue: {
    flex: 1,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
  },

  // ----- Items table -----
  tableWrapper: {
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: PRIMARY,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 3,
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
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_300,
  },
  tableRowAlt: {
    backgroundColor: GRAY_100,
  },
  tableRowDiscrepancy: {
    backgroundColor: RED_100,
  },
  tableCell: {
    fontSize: 7.5,
    color: GRAY_800,
  },
  tableCellRight: {
    fontSize: 7.5,
    color: GRAY_800,
    textAlign: 'right',
  },
  tableCellCenter: {
    fontSize: 7.5,
    color: GRAY_800,
    textAlign: 'center',
  },
  tableCellDiscrepancy: {
    fontSize: 7.5,
    color: RED_600,
    textAlign: 'center',
    fontFamily: 'Helvetica-Bold',
  },
  tableCellNote: {
    fontSize: 7,
    color: GRAY_500,
    fontStyle: 'italic',
  },

  // Column widths (total ≈ 100%)
  colNo:         { width: '4%' },
  colName:       { width: '22%' },
  colUnit:       { width: '7%' },
  colOrdQty:     { width: '8%' },
  colRecQty:     { width: '8%' },
  colBatch:      { width: '13%' },
  colExpire:     { width: '10%' },
  colPrice:      { width: '13%' },
  colSubtotal:   { width: '13%' },
  colNotes:      { width: '2%' }, // spacer / overflow

  // ----- Totals -----
  totalsWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 14,
  },
  totalsBox: {
    width: '40%',
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_300,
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
    paddingVertical: 5,
    paddingHorizontal: 6,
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

  // ----- Notes -----
  notesBox: {
    backgroundColor: GRAY_50,
    borderRadius: 4,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: GRAY_300,
    marginBottom: 14,
  },
  notesTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_600,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 8,
    color: GRAY_600,
    lineHeight: 1.5,
  },

  // ----- Legend -----
  legendWrapper: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendLabel: {
    fontSize: 7,
    color: GRAY_600,
  },

  // ----- Signature section -----
  signatureSection: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  signatureBox: {
    flex: 1,
    backgroundColor: GRAY_50,
    borderRadius: 4,
    padding: 10,
    borderWidth: 1,
    borderColor: GRAY_300,
    alignItems: 'center',
  },
  signatureRole: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_600,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 36,
  },
  signatureLine: {
    width: '80%',
    borderBottomWidth: 1,
    borderBottomColor: GRAY_300,
    marginBottom: 4,
  },
  signatureName: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: GRAY_800,
    textAlign: 'center',
  },
  signatureDate: {
    fontSize: 7,
    color: GRAY_500,
    textAlign: 'center',
    marginTop: 2,
  },

  // ----- Page number -----
  pageNumber: {
    position: 'absolute',
    bottom: 14,
    right: 32,
    fontSize: 7,
    color: GRAY_500,
  },
  pageDate: {
    position: 'absolute',
    bottom: 14,
    left: 32,
    fontSize: 7,
    color: GRAY_500,
  },
})

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StoreHeader({ data }: { data: GRNData }) {
  const isComplete = data.status === 'complete'
  return (
    <View style={styles.storeHeader}>
      <View style={styles.storeLeft}>
        <Text style={styles.storeName}>{data.storeInfo.name}</Text>
        <Text style={styles.storeAddress}>{data.storeInfo.address}</Text>
        <Text style={styles.storePhone}>Telp: {data.storeInfo.phone}</Text>
      </View>

      <View style={styles.docBadgeBlock}>
        <Text style={styles.docTitle}>Bukti Penerimaan Barang</Text>
        <Text style={styles.docNumber}>No. {data.grnNumber}</Text>
        <View style={isComplete ? styles.statusBadgeComplete : styles.statusBadgePartial}>
          <Text style={isComplete ? styles.statusTextComplete : styles.statusTextPartial}>
            {isComplete ? '✓  Penerimaan Lengkap' : '⚠  Penerimaan Sebagian'}
          </Text>
        </View>
      </View>
    </View>
  )
}

function MetaSection({ data }: { data: GRNData }) {
  return (
    <View style={styles.metaRow}>
      {/* GRN Info */}
      <View style={styles.metaBox}>
        <Text style={styles.metaBoxTitle}>Informasi Dokumen</Text>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>No. BPB</Text>
          <Text style={styles.metaValue}>: {data.grnNumber}</Text>
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Tanggal Terima</Text>
          <Text style={styles.metaValue}>: {data.receivedDate}</Text>
        </View>
        {data.poNumber ? (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Ref. No. PO</Text>
            <Text style={styles.metaValue}>: {data.poNumber}</Text>
          </View>
        ) : (
          <View style={styles.metaLine}>
            <Text style={styles.metaLabel}>Ref. No. PO</Text>
            <Text style={[styles.metaValue, { color: GRAY_500, fontFamily: 'Helvetica' }]}>
              : (Tanpa PO)
            </Text>
          </View>
        )}
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Status</Text>
          <Text style={[
            styles.metaValue,
            { color: data.status === 'complete' ? PRIMARY_DARK : AMBER },
          ]}>
            : {data.status === 'complete' ? 'Lengkap' : 'Sebagian'}
          </Text>
        </View>
      </View>

      {/* Supplier Info */}
      <View style={styles.metaBox}>
        <Text style={styles.metaBoxTitle}>Informasi Supplier</Text>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Nama Supplier</Text>
          <Text style={styles.metaValue}>: {data.supplier.name}</Text>
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Diterima Oleh</Text>
          <Text style={styles.metaValue}>: {data.receivedBy}</Text>
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.metaLabel}>Jml. Item</Text>
          <Text style={styles.metaValue}>: {data.items.length} item</Text>
        </View>
      </View>
    </View>
  )
}

function ItemsTable({ items }: { items: GRNData['items'] }) {
  return (
    <View style={styles.tableWrapper}>
      {/* Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderCell, styles.colNo]}>#</Text>
        <Text style={[styles.tableHeaderCell, styles.colName, { textAlign: 'left', paddingLeft: 2 }]}>
          Nama Produk
        </Text>
        <Text style={[styles.tableHeaderCell, styles.colUnit]}>Satuan</Text>
        <Text style={[styles.tableHeaderCell, styles.colOrdQty]}>Qty{'\n'}Pesan</Text>
        <Text style={[styles.tableHeaderCell, styles.colRecQty]}>Qty{'\n'}Terima</Text>
        <Text style={[styles.tableHeaderCell, styles.colBatch]}>No. Batch</Text>
        <Text style={[styles.tableHeaderCell, styles.colExpire]}>Exp. Date</Text>
        <Text style={[styles.tableHeaderCell, styles.colPrice]}>Hrg Satuan</Text>
        <Text style={[styles.tableHeaderCell, styles.colSubtotal]}>Subtotal</Text>
      </View>

      {/* Data rows */}
      {items.map((item, idx) => {
        // Flag if received < ordered (discrepancy)
        const hasDiscrepancy =
          item.quantityOrdered !== undefined &&
          item.quantityReceived < item.quantityOrdered

        const rowStyle = hasDiscrepancy
          ? styles.tableRowDiscrepancy
          : idx % 2 !== 0
          ? styles.tableRowAlt
          : undefined

        return (
          <View key={idx} style={[styles.tableRow, rowStyle ?? {}]}>
            <Text style={[styles.tableCell, styles.colNo, styles.tableCellCenter]}>
              {idx + 1}
            </Text>
            <View style={styles.colName}>
              <Text style={styles.tableCell}>{item.name}</Text>
              {item.notes ? (
                <Text style={styles.tableCellNote}>{item.notes}</Text>
              ) : null}
            </View>
            <Text style={[styles.tableCell, styles.colUnit, styles.tableCellCenter]}>
              {item.unitName}
            </Text>
            <Text style={[styles.tableCell, styles.colOrdQty, styles.tableCellCenter]}>
              {item.quantityOrdered ?? '-'}
            </Text>
            <Text
              style={[
                hasDiscrepancy ? styles.tableCellDiscrepancy : styles.tableCell,
                styles.colRecQty,
                !hasDiscrepancy ? styles.tableCellCenter : {},
              ]}
            >
              {item.quantityReceived}
            </Text>
            <Text style={[styles.tableCell, styles.colBatch, styles.tableCellCenter]}>
              {item.batchNumber ?? '-'}
            </Text>
            <Text style={[styles.tableCell, styles.colExpire, styles.tableCellCenter]}>
              {item.expireDate ?? '-'}
            </Text>
            <Text style={[styles.tableCell, styles.colPrice, styles.tableCellRight]}>
              {formatRupiah(item.unitPrice)}
            </Text>
            <Text style={[styles.tableCell, styles.colSubtotal, styles.tableCellRight]}>
              {formatRupiah(item.subtotal)}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

function Totals({ data }: { data: GRNData }) {
  const itemCount = data.items.length
  const totalQtyReceived = data.items.reduce((s, i) => s + i.quantityReceived, 0)

  return (
    <View style={styles.totalsWrapper}>
      <View style={styles.totalsBox}>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Jumlah Item</Text>
          <Text style={styles.totalsValue}>{itemCount} item</Text>
        </View>
        <View style={styles.totalsRow}>
          <Text style={styles.totalsLabel}>Total Qty Diterima</Text>
          <Text style={styles.totalsValue}>{totalQtyReceived}</Text>
        </View>
        <View style={styles.grandTotalRow}>
          <Text style={styles.grandTotalLabel}>Total Nilai</Text>
          <Text style={styles.grandTotalValue}>{formatRupiah(data.totalAmount)}</Text>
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

function Legend() {
  return (
    <View style={styles.legendWrapper}>
      <View style={styles.legendItem}>
        <View style={[styles.legendSwatch, { backgroundColor: WHITE, borderWidth: 0.5, borderColor: GRAY_300 }]} />
        <Text style={styles.legendLabel}>Normal</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendSwatch, { backgroundColor: RED_100 }]} />
        <Text style={styles.legendLabel}>Qty diterima &lt; qty dipesan (selisih)</Text>
      </View>
    </View>
  )
}

function SignatureSection({ receivedBy }: { receivedBy: string }) {
  return (
    <View style={styles.signatureSection}>
      {/* Received by */}
      <View style={styles.signatureBox}>
        <Text style={styles.signatureRole}>Diterima Oleh</Text>
        <View style={styles.signatureLine} />
        <Text style={styles.signatureName}>{receivedBy}</Text>
        <Text style={styles.signatureDate}>Penerima / Gudang</Text>
      </View>

      {/* Checked by */}
      <View style={styles.signatureBox}>
        <Text style={styles.signatureRole}>Diperiksa Oleh</Text>
        <View style={styles.signatureLine} />
        <Text style={styles.signatureName}>________________________</Text>
        <Text style={styles.signatureDate}>Kepala Gudang / QC</Text>
      </View>

      {/* Approved by */}
      <View style={styles.signatureBox}>
        <Text style={styles.signatureRole}>Disetujui Oleh</Text>
        <View style={styles.signatureLine} />
        <Text style={styles.signatureName}>________________________</Text>
        <Text style={styles.signatureDate}>Manajer / Pemilik</Text>
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function GRNTemplate({ data }: { data: GRNData }) {
  return (
    <Document
      title={`BPB - ${data.grnNumber}`}
      author={data.storeInfo.name}
      subject="Bukti Penerimaan Barang (GRN)"
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Store header + document identity */}
        <StoreHeader data={data} />

        {/* Document meta */}
        <MetaSection data={data} />

        {/* Items table */}
        <ItemsTable items={data.items} />

        {/* Legend */}
        <Legend />

        {/* Totals */}
        <Totals data={data} />

        {/* Notes */}
        <NotesSection notes={data.notes} />

        {/* Signatures */}
        <SignatureSection receivedBy={data.receivedBy} />

        {/* Footer — page number */}
        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} / ${totalPages}`
          }
          fixed
        />
        <Text style={styles.pageDate} fixed>
          Dicetak: {new Date().toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </Page>
    </Document>
  )
}
