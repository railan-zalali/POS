import { createElement } from 'react'

import { ReportTemplate, type ReportData } from '@/lib/pdf/ReportTemplate'
import { downloadPdfDocument } from '@/lib/pdf/download'
import { downloadCsv, downloadXlsx, printTableReport } from '@/lib/utils/export'

export type TableReportExport = {
  filenameBase: string
  sheetName: string
  title: string
  subtitle?: string
  dateRange?: string
  generatedAt: string
  generatedBy: string
  storeName: string
  storeAddress: string
  headers: string[]
  rows: Array<Array<string | number | null | undefined>>
  summary?: Array<{ label: string; value: string }>
}

export function buildTabularReportData(params: TableReportExport): ReportData {
  return {
    title: params.title,
    subtitle: params.subtitle,
    dateRange: params.dateRange,
    generatedAt: params.generatedAt,
    generatedBy: params.generatedBy,
    columns: params.headers.map((header, index) => ({
      key: String(index),
      label: header,
    })),
    rows: params.rows.map((row) =>
      row.reduce<Record<string, string | number>>((acc, value, index) => {
        acc[String(index)] = value ?? '-'
        return acc
      }, {}),
    ),
    summary: params.summary,
    storeInfo: {
      name: params.storeName,
      address: params.storeAddress,
    },
  }
}

export function exportTableCsv(params: Pick<TableReportExport, 'filenameBase' | 'headers' | 'rows'>) {
  downloadCsv(`${params.filenameBase}.csv`, params.headers, params.rows)
}

export async function exportTableXlsx(params: TableReportExport) {
  await downloadXlsx(`${params.filenameBase}.xlsx`, params.sheetName, params.headers, params.rows)
}

export function exportTablePrint(params: TableReportExport) {
  printTableReport(params.title, params.subtitle ?? '', params.headers, params.rows)
}

export async function exportTablePdf(params: TableReportExport) {
  const reportData = buildTabularReportData(params)
  await downloadPdfDocument(createElement(ReportTemplate, { data: reportData }), `${params.filenameBase}.pdf`)
}
