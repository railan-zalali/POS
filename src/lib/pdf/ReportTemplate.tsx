import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ReportData {
  title: string;
  subtitle?: string;
  dateRange?: string;
  generatedAt: string;
  generatedBy: string;
  columns: Array<{
    key: string;
    label: string;
    align?: "left" | "right" | "center";
    width?: number; // percentage 0-100, e.g. 15 means "15%"
  }>;
  rows: Array<Record<string, string | number>>;
  summary?: Array<{ label: string; value: string }>;
  storeInfo: {
    name: string;
    address: string;
  };
}

// ---------------------------------------------------------------------------
// Design tokens
// ---------------------------------------------------------------------------

const PRIMARY = "#16a34a";
const PRIMARY_DARK = "#15803d";
const GRAY_50 = "#f9fafb";
const GRAY_100 = "#f3f4f6";
const GRAY_200 = "#e5e7eb";
const GRAY_300 = "#d1d5db";
const GRAY_500 = "#6b7280";
const GRAY_600 = "#4b5563";
const GRAY_800 = "#1f2937";
const WHITE = "#ffffff";

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: GRAY_800,
    paddingTop: 30,
    paddingBottom: 44,
    paddingHorizontal: 30,
    backgroundColor: WHITE,
  },

  // ----- Report header -----
  reportHeader: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  storeBlock: {
    flex: 1,
  },
  storeName: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: PRIMARY,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  storeAddress: {
    fontSize: 7.5,
    color: GRAY_600,
    maxWidth: 260,
  },
  docInfoBlock: {
    alignItems: "flex-end",
  },
  generatedAtText: {
    fontSize: 7.5,
    color: GRAY_500,
    marginBottom: 2,
  },
  generatedByText: {
    fontSize: 7.5,
    color: GRAY_500,
  },

  titleBlock: {
    alignItems: "center",
    marginTop: 6,
  },
  reportTitle: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: GRAY_800,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 3,
  },
  reportSubtitle: {
    fontSize: 9,
    color: GRAY_600,
    marginBottom: 3,
  },
  dateRangeBadge: {
    backgroundColor: GRAY_100,
    borderRadius: 20,
    paddingVertical: 3,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: GRAY_300,
  },
  dateRangeText: {
    fontSize: 8,
    color: GRAY_600,
    fontFamily: "Helvetica-Bold",
  },

  // ----- Table -----
  tableWrapper: {
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: PRIMARY,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 3,
    marginBottom: 1,
  },
  tableHeaderCell: {
    color: WHITE,
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_200,
    minHeight: 18,
  },
  tableRowEven: {
    backgroundColor: GRAY_50,
  },
  tableCell: {
    fontSize: 8,
    color: GRAY_800,
  },

  // ----- Summary section -----
  summaryWrapper: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 14,
  },
  summaryBox: {
    width: "45%",
    borderWidth: 1,
    borderColor: GRAY_200,
    borderRadius: 4,
    overflow: "hidden",
  },
  summaryTitle: {
    backgroundColor: GRAY_100,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: GRAY_200,
  },
  summaryTitleText: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: PRIMARY_DARK,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_200,
  },
  summaryLastRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: PRIMARY,
  },
  summaryLabel: {
    fontSize: 8,
    color: GRAY_600,
  },
  summaryValue: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: GRAY_800,
    textAlign: "right",
  },
  summaryLabelLast: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: WHITE,
  },
  summaryValueLast: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: WHITE,
    textAlign: "right",
  },

  // ----- Footer -----
  footerLine: {
    position: "absolute",
    bottom: 30,
    left: 30,
    right: 30,
    borderTopWidth: 0.5,
    borderTopColor: GRAY_300,
  },
  pageNumber: {
    position: "absolute",
    bottom: 14,
    right: 30,
    fontSize: 7,
    color: GRAY_500,
  },
  footerStoreName: {
    position: "absolute",
    bottom: 14,
    left: 30,
    fontSize: 7,
    color: GRAY_500,
  },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Convert a column width (number, optional) to a flex-style string.
 * Falls back to distributing equally if no widths are defined.
 */
function colStyle(width: number | undefined, colCount: number) {
  if (width !== undefined) {
    return { width: `${width}%` as const };
  }
  void colCount;
  // Equal distribution
  return { flex: 1 };
}

function alignStyle(align: "left" | "right" | "center" | undefined): {
  textAlign: "left" | "right" | "center";
} {
  return { textAlign: align ?? "left" };
}

function cellValue(value: string | number | undefined): string {
  if (value === undefined || value === null) return "-";
  return String(value);
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ReportHeader({ data }: { data: ReportData }) {
  return (
    <View style={styles.reportHeader}>
      {/* Top row: store info (left) + generation info (right) */}
      <View style={styles.headerTopRow}>
        <View style={styles.storeBlock}>
          <Text style={styles.storeName}>{data.storeInfo.name}</Text>
          <Text style={styles.storeAddress}>{data.storeInfo.address}</Text>
        </View>
        <View style={styles.docInfoBlock}>
          <Text style={styles.generatedAtText}>
            Dicetak: {data.generatedAt}
          </Text>
          <Text style={styles.generatedByText}>Oleh: {data.generatedBy}</Text>
        </View>
      </View>

      {/* Centered title block */}
      <View style={styles.titleBlock}>
        <Text style={styles.reportTitle}>{data.title}</Text>
        {data.subtitle ? (
          <Text style={styles.reportSubtitle}>{data.subtitle}</Text>
        ) : null}
        {data.dateRange ? (
          <View style={styles.dateRangeBadge}>
            <Text style={styles.dateRangeText}>Periode: {data.dateRange}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function DataTable({ data }: { data: ReportData }) {
  const { columns, rows } = data;
  const colCount = columns.length;

  return (
    <View style={styles.tableWrapper}>
      {/* Header row */}
      <View style={styles.tableHeader}>
        {columns.map((col) => (
          <Text
            key={col.key}
            style={[
              styles.tableHeaderCell,
              colStyle(col.width, colCount),
              alignStyle(col.align),
            ]}
          >
            {col.label}
          </Text>
        ))}
      </View>

      {/* Data rows */}
      {rows.map((row, rowIdx) => (
        <View
          key={rowIdx}
          style={[styles.tableRow, rowIdx % 2 !== 0 ? styles.tableRowEven : {}]}
        >
          {columns.map((col) => (
            <Text
              key={col.key}
              style={[
                styles.tableCell,
                colStyle(col.width, colCount),
                alignStyle(col.align),
              ]}
            >
              {cellValue(row[col.key])}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function SummarySection({ summary }: { summary: ReportData["summary"] }) {
  if (!summary || summary.length === 0) return null;

  const middleRows = summary.slice(0, -1);
  const lastRow = summary[summary.length - 1];

  return (
    <View style={styles.summaryWrapper}>
      <View style={styles.summaryBox}>
        {/* Title bar */}
        <View style={styles.summaryTitle}>
          <Text style={styles.summaryTitleText}>Ringkasan</Text>
        </View>

        {/* Middle rows */}
        {middleRows.map((item, idx) => (
          <View key={idx} style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{item.label}</Text>
            <Text style={styles.summaryValue}>{item.value}</Text>
          </View>
        ))}

        {/* Last row — highlighted */}
        {lastRow && (
          <View style={styles.summaryLastRow}>
            <Text style={styles.summaryLabelLast}>{lastRow.label}</Text>
            <Text style={styles.summaryValueLast}>{lastRow.value}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main exported component
// ---------------------------------------------------------------------------

export function ReportTemplate({ data }: { data: ReportData }) {
  return (
    <Document
      title={data.title}
      author={data.storeInfo.name}
      subject={data.subtitle ?? data.title}
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Report header */}
        <ReportHeader data={data} />

        {/* Data table */}
        <DataTable data={data} />

        {/* Summary */}
        <SummarySection summary={data.summary} />

        {/* Footer */}
        <View style={styles.footerLine} fixed />
        <Text style={styles.footerStoreName} fixed>
          {data.storeInfo.name}
        </Text>
        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `Halaman ${pageNumber} / ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  );
}
