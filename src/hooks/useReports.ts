'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ReportFilters, DashboardKPI } from '@/types/app'
import { getCurrentWeekRange } from '@/lib/utils/date'

// ─── Report-specific return types ────────────────────────────────────────────

export interface SalesReportRow {
  date: string
  invoiceNumber: string
  customerName: string | null
  cashierId: string
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  paymentMethod: string
  status: string
  itemCount?: number
}

export interface SalesReportData {
  rows: SalesReportRow[]
  totalRevenue: number
  totalTransactions: number
  totalDiscount: number
  totalTax: number
  averageTransactionValue: number
  byPaymentMethod: Record<string, { count: number; amount: number }>
  byDate: Array<{ date: string; amount: number; count: number }>
}

export interface PurchasesReportRow {
  date: string
  poNumber: string
  supplierName: string | null
  subtotal: number
  taxAmount: number
  totalAmount: number
  status: string
}

export interface PurchasesReportData {
  rows: PurchasesReportRow[]
  totalSpend: number
  totalOrders: number
  bySupplier: Array<{ supplierId: string; supplierName: string; amount: number; count: number }>
  byDate: Array<{ date: string; amount: number; count: number }>
}

export interface StockReportRow {
  productId: string
  productCode: string
  productName: string
  categoryName: string | null
  currentStock: number
  minStock: number | null
  isLowStock: boolean
  unitName: string | null
  purchasePrice: number | null
  sellingPrice: number | null
  stockValue: number
  activeBatchCount: number
}

export interface StockReportData {
  rows: StockReportRow[]
  totalProducts: number
  totalStockValue: number
  lowStockCount: number
  outOfStockCount: number
}

export interface ProfitReportRow {
  date: string
  invoiceNumber: string
  revenue: number
  cogs: number
  grossProfit: number
  grossMarginPercent: number
}

export interface ProfitReportData {
  rows: ProfitReportRow[]
  totalRevenue: number
  totalCogs: number
  totalGrossProfit: number
  averageMarginPercent: number
  byDate: Array<{ date: string; revenue: number; cogs: number; profit: number }>
}

export interface ReceivablesRow {
  customerId: string
  customerName: string
  phone: string | null
  creditLimit: number
  outstandingBalance: number
  availableCredit: number
  utilizationPercent: number
  lastTransactionDate: string | null
}

export interface ReceivablesReportData {
  rows: ReceivablesRow[]
  totalOutstanding: number
  totalCustomersWithBalance: number
  overLimitCount: number
}

export interface ExpiryRow {
  batchId: string
  batchNumber: string
  productId: string
  productName: string
  productCode: string
  categoryName: string | null
  remainingQty: number
  unitName: string | null
  expireDate: string
  daysUntilExpiry: number
  purchasePrice: number
  stockValue: number
}

export interface ExpiryReportData {
  rows: ExpiryRow[]
  expiredCount: number
  expiringTodayCount: number
  expiringThisWeekCount: number
  totalAtRiskValue: number
}

export interface BestsellersRow {
  productId: string
  productCode: string
  productName: string
  categoryName: string | null
  quantitySold: number
  unitName: string | null
  revenue: number
  transactionCount: number
}

export interface BestsellersReportData {
  rows: BestsellersRow[]
  topProductByQuantity: BestsellersRow | null
  topProductByRevenue: BestsellersRow | null
}

export interface RecentTransactionRow {
  id: string
  invoiceNumber: string
  transactionDate: string
  customerName: string | null
  cashierId: string
  totalAmount: number
  paymentMethod: string
  status: string | null
}

export interface CategoryBreakdownRow {
  categoryId: string
  categoryName: string
  amount: number
  count: number
}

// ─── Per-report loading / error state ────────────────────────────────────────

interface ReportState<T> {
  data: T | null
  isLoading: boolean
  error: string | null
}

function createInitialState<T>(): ReportState<T> {
  return { data: null, isLoading: false, error: null }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useReports() {
  // ── Per-report state ───────────────────────────────────────────────────────
  const [salesReport, setSalesReport] = useState<ReportState<SalesReportData>>(
    createInitialState()
  )
  const [purchasesReport, setPurchasesReport] = useState<
    ReportState<PurchasesReportData>
  >(createInitialState())
  const [stockReport, setStockReport] = useState<ReportState<StockReportData>>(
    createInitialState()
  )
  const [profitReport, setProfitReport] = useState<ReportState<ProfitReportData>>(
    createInitialState()
  )
  const [receivablesReport, setReceivablesReport] = useState<
    ReportState<ReceivablesReportData>
  >(createInitialState())
  const [expiryReport, setExpiryReport] = useState<ReportState<ExpiryReportData>>(
    createInitialState()
  )
  const [bestsellersReport, setBestsellersReport] = useState<
    ReportState<BestsellersReportData>
  >(createInitialState())
  const [dashboardKPI, setDashboardKPI] = useState<ReportState<DashboardKPI>>(
    createInitialState()
  )
  const [recentTransactions, setRecentTransactions] = useState<
    ReportState<RecentTransactionRow[]>
  >(createInitialState())
  const [categoryBreakdown, setCategoryBreakdown] = useState<
    ReportState<CategoryBreakdownRow[]>
  >(createInitialState())

  // ─── Helpers ──────────────────────────────────────────────────────────────

  function isoDate(d: Date): string {
    return d.toISOString().split('T')[0]
  }

  // ── 1. Sales Report ────────────────────────────────────────────────────────

  const fetchSalesReport = useCallback(
    async (filters: ReportFilters): Promise<SalesReportData> => {
      const supabase = createClient()
      setSalesReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        let query = supabase
          .from('sales_transactions')
          .select('*')
          .neq('status', 'cancelled')
          .order('transaction_date', { ascending: true })

        if (filters.dateRange?.from) {
          query = query.gte('transaction_date', isoDate(filters.dateRange.from))
        }
        if (filters.dateRange?.to) {
          query = query.lte('transaction_date', isoDate(filters.dateRange.to))
        }
        if (filters.customerId) {
          query = query.eq('customer_id', filters.customerId)
        }
        if (filters.cashierId) {
          query = query.eq('cashier_id', filters.cashierId)
        }
        if (filters.paymentMethod) {
          query = query.eq('payment_method', filters.paymentMethod as never)
        }
        if (filters.status) {
          query = query.eq('status', filters.status as never)
        }

        const { data, error: fetchError } = await query

        if (fetchError) {
          throw new Error(fetchError.message)
        }

        let rows = data ?? []

        if (filters.productId || filters.categoryId) {
          const txIds = rows.map((row) => row.id)
          if (txIds.length > 0) {
            let itemsQuery = supabase
              .from('sales_transaction_items')
              .select('transaction_id, product_id, products(category_id)')
              .in('transaction_id', txIds)

            if (filters.productId) {
              itemsQuery = itemsQuery.eq('product_id', filters.productId)
            }

            const { data: itemRows, error: itemError } = await itemsQuery
            if (itemError) {
              throw new Error(itemError.message)
            }

            const matchedTxIds = new Set<string>()
            for (const item of itemRows ?? []) {
              const categoryId = (item.products as { category_id?: string | null } | null)?.category_id ?? null
              if (filters.categoryId && categoryId !== filters.categoryId) {
                continue
              }
              matchedTxIds.add(item.transaction_id)
            }

            rows = rows.filter((row) => matchedTxIds.has(row.id))
          } else {
            rows = []
          }
        }

        const reportRows: SalesReportRow[] = rows.map((r) => ({
          date: r.transaction_date,
          invoiceNumber: r.invoice_number,
          customerName: r.customer_name,
          cashierId: r.cashier_id,
          subtotal: r.subtotal,
          discountAmount: r.discount_amount ?? 0,
          taxAmount: r.tax_amount ?? 0,
          totalAmount: r.total_amount,
          paymentMethod: r.payment_method,
          status: r.status ?? 'completed',
        }))

        const totalRevenue = rows.reduce((s, r) => s + r.total_amount, 0)
        const totalDiscount = rows.reduce((s, r) => s + (r.discount_amount ?? 0), 0)
        const totalTax = rows.reduce((s, r) => s + (r.tax_amount ?? 0), 0)

        // By payment method
        const byPaymentMethod: Record<string, { count: number; amount: number }> = {}
        for (const r of rows) {
          const m = r.payment_method
          if (!byPaymentMethod[m]) byPaymentMethod[m] = { count: 0, amount: 0 }
          byPaymentMethod[m].count += 1
          byPaymentMethod[m].amount += r.total_amount
        }

        // By date
        const byDateMap: Record<string, { amount: number; count: number }> = {}
        for (const r of rows) {
          const d = r.transaction_date
          if (!byDateMap[d]) byDateMap[d] = { amount: 0, count: 0 }
          byDateMap[d].amount += r.total_amount
          byDateMap[d].count += 1
        }
        const byDate = Object.entries(byDateMap).map(([date, v]) => ({
          date,
          ...v,
        }))

        const result: SalesReportData = {
          rows: reportRows,
          totalRevenue,
          totalTransactions: rows.length,
          totalDiscount,
          totalTax,
          averageTransactionValue: rows.length > 0 ? totalRevenue / rows.length : 0,
          byPaymentMethod,
          byDate,
        }

        setSalesReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat laporan penjualan'
        console.error('[useReports] fetchSalesReport:', err)
        setSalesReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    []
  )

  // ── 2. Purchases Report ────────────────────────────────────────────────────

  const fetchPurchasesReport = useCallback(
    async (filters: ReportFilters): Promise<PurchasesReportData> => {
      const supabase = createClient()
      setPurchasesReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        let query = supabase
          .from('purchase_orders')
          .select('*')
          .order('order_date', { ascending: true })

        if (filters.dateRange?.from) {
          query = query.gte('order_date', isoDate(filters.dateRange.from))
        }
        if (filters.dateRange?.to) {
          query = query.lte('order_date', isoDate(filters.dateRange.to))
        }
        if (filters.supplierId) {
          query = query.eq('supplier_id', filters.supplierId)
        }
        if (filters.status) {
          query = query.eq('status', filters.status as never)
        }

        const { data, error: fetchError } = await query
        if (fetchError) throw new Error(fetchError.message)

        const rows = data ?? []

        const reportRows: PurchasesReportRow[] = rows.map((r) => ({
          date: r.order_date,
          poNumber: r.po_number,
          supplierName: r.supplier_name,
          subtotal: r.subtotal ?? 0,
          taxAmount: r.tax_amount ?? 0,
          totalAmount: r.total_amount ?? 0,
          status: r.status ?? 'draft',
        }))

        const totalSpend = rows.reduce((s, r) => s + (r.total_amount ?? 0), 0)

        // By supplier
        const bySupplierMap: Record<
          string,
          { supplierName: string; amount: number; count: number }
        > = {}
        for (const r of rows) {
          const sid = r.supplier_id
          if (!bySupplierMap[sid])
            bySupplierMap[sid] = {
              supplierName: r.supplier_name ?? sid,
              amount: 0,
              count: 0,
            }
          bySupplierMap[sid].amount += r.total_amount ?? 0
          bySupplierMap[sid].count += 1
        }
        const bySupplier = Object.entries(bySupplierMap).map(
          ([supplierId, v]) => ({ supplierId, ...v })
        )

        // By date
        const byDateMap: Record<string, { amount: number; count: number }> = {}
        for (const r of rows) {
          const d = r.order_date
          if (!byDateMap[d]) byDateMap[d] = { amount: 0, count: 0 }
          byDateMap[d].amount += r.total_amount ?? 0
          byDateMap[d].count += 1
        }
        const byDate = Object.entries(byDateMap).map(([date, v]) => ({
          date,
          ...v,
        }))

        const result: PurchasesReportData = {
          rows: reportRows,
          totalSpend,
          totalOrders: rows.length,
          bySupplier,
          byDate,
        }

        setPurchasesReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat laporan pembelian'
        console.error('[useReports] fetchPurchasesReport:', err)
        setPurchasesReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    []
  )

  // ── 3. Stock Report ────────────────────────────────────────────────────────

  const fetchStockReport = useCallback(async (): Promise<StockReportData> => {
    const supabase = createClient()
    setStockReport((s) => ({ ...s, isLoading: true, error: null }))

    try {
      const { data, error: fetchError } = await supabase
        .from('products')
        .select(
          `
          id,
          code,
          name,
          current_stock,
          min_stock,
          purchase_price,
          selling_price,
          is_active,
          categories (
            name
          ),
          product_units (
            is_base_unit,
            units (
              name,
              symbol
            )
          ),
          product_batches (
            id,
            status,
            remaining_qty
          )
        `
        )
        .eq('is_active', true)
        .order('name', { ascending: true })

      if (fetchError) throw new Error(fetchError.message)

      const products = (data ?? []) as unknown as Array<{
        id: string
        code: string
        name: string
        current_stock: number | null
        min_stock: number | null
        purchase_price: number | null
        selling_price: number | null
        is_active: boolean | null
        categories: { name: string } | null
        product_units: Array<{
          is_base_unit: boolean | null
          units: { name: string; symbol: string } | null
        }>
        product_batches: Array<{
          id: string
          status: string | null
          remaining_qty: number
        }>
      }>

      const rows: StockReportRow[] = products.map((p) => {
        const baseUnit = p.product_units.find((pu) => pu.is_base_unit)
        const currentStock = p.current_stock ?? 0
        const minStock = p.min_stock ?? null
        const activeBatches = p.product_batches.filter(
          (b) => b.status === 'active' && b.remaining_qty > 0
        )

        return {
          productId: p.id,
          productCode: p.code,
          productName: p.name,
          categoryName: p.categories?.name ?? null,
          currentStock,
          minStock,
          isLowStock:
            minStock != null ? currentStock <= minStock : false,
          unitName: baseUnit?.units?.name ?? null,
          purchasePrice: p.purchase_price,
          sellingPrice: p.selling_price,
          stockValue: currentStock * (p.purchase_price ?? 0),
          activeBatchCount: activeBatches.length,
        }
      })

      const totalStockValue = rows.reduce((s, r) => s + r.stockValue, 0)
      const lowStockCount = rows.filter((r) => r.isLowStock).length
      const outOfStockCount = rows.filter((r) => r.currentStock === 0).length

      const result: StockReportData = {
        rows,
        totalProducts: rows.length,
        totalStockValue,
        lowStockCount,
        outOfStockCount,
      }

      setStockReport({ data: result, isLoading: false, error: null })
      return result
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat laporan stok'
      console.error('[useReports] fetchStockReport:', err)
      setStockReport((s) => ({ ...s, isLoading: false, error: msg }))
      throw err
    }
  }, [])

  // ── 4. Profit Report ───────────────────────────────────────────────────────

  const fetchProfitReport = useCallback(
    async (filters: ReportFilters): Promise<ProfitReportData> => {
      const supabase = createClient()
      setProfitReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        // Fetch completed transactions in the period
        let txQuery = supabase
          .from('sales_transactions')
          .select('id, transaction_date, invoice_number, total_amount, discount_amount, tax_amount')
          .eq('status', 'completed')
          .order('transaction_date', { ascending: true })

        if (filters.dateRange?.from) {
          txQuery = txQuery.gte('transaction_date', isoDate(filters.dateRange.from))
        }
        if (filters.dateRange?.to) {
          txQuery = txQuery.lte('transaction_date', isoDate(filters.dateRange.to))
        }
        if (filters.cashierId) {
          txQuery = txQuery.eq('cashier_id', filters.cashierId)
        }

        const { data: txData, error: txError } = await txQuery
        if (txError) throw new Error(txError.message)

        const transactions = txData ?? []

        // Fetch all items for those transactions to compute COGS
        const txIds = transactions.map((t) => t.id)

        let cogs = 0
        const cogsByTxId: Record<string, number> = {}

        if (txIds.length > 0) {
          const { data: itemsData, error: itemsError } = await supabase
            .from('sales_transaction_items')
            .select('transaction_id, quantity, purchase_price, subtotal')
            .in('transaction_id', txIds)

          if (itemsError) throw new Error(itemsError.message)

          for (const item of itemsData ?? []) {
            const itemCogs =
              (item.quantity ?? 0) * (item.purchase_price ?? 0)
            cogs += itemCogs
            cogsByTxId[item.transaction_id] =
              (cogsByTxId[item.transaction_id] ?? 0) + itemCogs
          }
        }

        const rows: ProfitReportRow[] = transactions.map((t) => {
          const revenue = t.total_amount
          const txCogs = cogsByTxId[t.id] ?? 0
          const grossProfit = revenue - txCogs
          return {
            date: t.transaction_date,
            invoiceNumber: t.invoice_number,
            revenue,
            cogs: txCogs,
            grossProfit,
            grossMarginPercent:
              revenue > 0 ? (grossProfit / revenue) * 100 : 0,
          }
        })

        const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0)
        const totalGrossProfit = rows.reduce((s, r) => s + r.grossProfit, 0)

        // Aggregate by date
        const byDateMap: Record<
          string,
          { revenue: number; cogs: number; profit: number }
        > = {}
        for (const r of rows) {
          if (!byDateMap[r.date])
            byDateMap[r.date] = { revenue: 0, cogs: 0, profit: 0 }
          byDateMap[r.date].revenue += r.revenue
          byDateMap[r.date].cogs += r.cogs
          byDateMap[r.date].profit += r.grossProfit
        }
        const byDate = Object.entries(byDateMap).map(([date, v]) => ({
          date,
          ...v,
        }))

        const result: ProfitReportData = {
          rows,
          totalRevenue,
          totalCogs: cogs,
          totalGrossProfit,
          averageMarginPercent:
            totalRevenue > 0 ? (totalGrossProfit / totalRevenue) * 100 : 0,
          byDate,
        }

        setProfitReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat laporan laba rugi'
        console.error('[useReports] fetchProfitReport:', err)
        setProfitReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    []
  )

  // ── 5. Receivables Report ──────────────────────────────────────────────────

  const fetchReceivablesReport =
    useCallback(async (): Promise<ReceivablesReportData> => {
      const supabase = createClient()
      setReceivablesReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        const { data, error: fetchError } = await supabase
          .from('customers')
          .select('id, name, phone, credit_limit, outstanding_balance')
          .eq('is_active', true)
          .gt('outstanding_balance', 0)
          .order('outstanding_balance', { ascending: false })

        if (fetchError) throw new Error(fetchError.message)

        const customers = data ?? []

        // Fetch last transaction date per customer
        const customerIds = customers.map((c) => c.id)
        const lastTxMap: Record<string, string | null> = {}

        if (customerIds.length > 0) {
          const { data: lastTxData } = await supabase
            .from('sales_transactions')
            .select('customer_id, transaction_date')
            .in('customer_id', customerIds)
            .eq('status', 'completed')
            .order('transaction_date', { ascending: false })

          for (const tx of lastTxData ?? []) {
            if (tx.customer_id && !lastTxMap[tx.customer_id]) {
              lastTxMap[tx.customer_id] = tx.transaction_date
            }
          }
        }

        const rows: ReceivablesRow[] = customers.map((c) => {
          const creditLimit = c.credit_limit ?? 0
          const outstanding = c.outstanding_balance ?? 0
          const availableCredit = Math.max(0, creditLimit - outstanding)
          return {
            customerId: c.id,
            customerName: c.name,
            phone: c.phone,
            creditLimit,
            outstandingBalance: outstanding,
            availableCredit,
            utilizationPercent:
              creditLimit > 0 ? (outstanding / creditLimit) * 100 : 100,
            lastTransactionDate: lastTxMap[c.id] ?? null,
          }
        })

        const totalOutstanding = rows.reduce(
          (s, r) => s + r.outstandingBalance,
          0
        )
        const overLimitCount = rows.filter(
          (r) => r.creditLimit > 0 && r.outstandingBalance > r.creditLimit
        ).length

        const result: ReceivablesReportData = {
          rows,
          totalOutstanding,
          totalCustomersWithBalance: rows.length,
          overLimitCount,
        }

        setReceivablesReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat laporan piutang'
        console.error('[useReports] fetchReceivablesReport:', err)
        setReceivablesReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    }, [])

  // ── 6. Expiry Report ───────────────────────────────────────────────────────

  const fetchExpiryReport = useCallback(
    async (daysAhead: number = 30): Promise<ExpiryReportData> => {
      const supabase = createClient()
      setExpiryReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        const today = new Date()

        const cutoff = new Date(today)
        cutoff.setDate(cutoff.getDate() + daysAhead)
        const cutoffStr = isoDate(cutoff)

        // Fetch batches with an expire_date within the window (including already expired)
        const { data, error: fetchError } = await supabase
          .from('product_batches')
          .select(
            `
            id,
            batch_number,
            product_id,
            remaining_qty,
            expire_date,
            purchase_price,
            units (
              name,
              symbol
            ),
            products (
              code,
              name,
              is_active,
              categories (
                name
              )
            )
          `
          )
          .not('expire_date', 'is', null)
          .lte('expire_date', cutoffStr)
          .gt('remaining_qty', 0)
          .order('expire_date', { ascending: true })

        if (fetchError) throw new Error(fetchError.message)

        const batches = (data ?? []) as unknown as Array<{
          id: string
          batch_number: string
          product_id: string
          remaining_qty: number
          expire_date: string
          purchase_price: number
          units: { name: string; symbol: string } | null
          products: {
            code: string
            name: string
            is_active: boolean | null
            categories: { name: string } | null
          } | null
        }>

        const rows: ExpiryRow[] = batches.map((b) => {
          const expDate = new Date(b.expire_date)
          const diffMs = expDate.getTime() - today.getTime()
          const daysUntilExpiry = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

          return {
            batchId: b.id,
            batchNumber: b.batch_number,
            productId: b.product_id,
            productName: b.products?.name ?? b.product_id,
            productCode: b.products?.code ?? '',
            categoryName: b.products?.categories?.name ?? null,
            remainingQty: b.remaining_qty,
            unitName: b.units?.name ?? null,
            expireDate: b.expire_date,
            daysUntilExpiry,
            purchasePrice: b.purchase_price,
            stockValue: b.remaining_qty * b.purchase_price,
          }
        })

        const expiredCount = rows.filter((r) => r.daysUntilExpiry <= 0).length
        const expiringTodayCount = rows.filter(
          (r) => r.daysUntilExpiry > 0 && r.daysUntilExpiry <= 1
        ).length
        const expiringThisWeekCount = rows.filter(
          (r) => r.daysUntilExpiry > 0 && r.daysUntilExpiry <= 7
        ).length
        const totalAtRiskValue = rows.reduce((s, r) => s + r.stockValue, 0)

        const result: ExpiryReportData = {
          rows,
          expiredCount,
          expiringTodayCount,
          expiringThisWeekCount,
          totalAtRiskValue,
        }

        setExpiryReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat laporan kadaluarsa'
        console.error('[useReports] fetchExpiryReport:', err)
        setExpiryReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    []
  )

  // ── 7. Bestsellers Report ──────────────────────────────────────────────────

  const fetchBestsellersReport = useCallback(
    async (filters: ReportFilters): Promise<BestsellersReportData> => {
      const supabase = createClient()
      setBestsellersReport((s) => ({ ...s, isLoading: true, error: null }))

      try {
        // Get completed transactions in the period first
        let txQuery = supabase
          .from('sales_transactions')
          .select('id')
          .eq('status', 'completed')

        if (filters.dateRange?.from) {
          txQuery = txQuery.gte('transaction_date', isoDate(filters.dateRange.from))
        }
        if (filters.dateRange?.to) {
          txQuery = txQuery.lte('transaction_date', isoDate(filters.dateRange.to))
        }
        if (filters.cashierId) {
          txQuery = txQuery.eq('cashier_id', filters.cashierId)
        }

        const { data: txData, error: txError } = await txQuery
        if (txError) throw new Error(txError.message)

        const txIds = (txData ?? []).map((t) => t.id)

        if (txIds.length === 0) {
          const empty: BestsellersReportData = {
            rows: [],
            topProductByQuantity: null,
            topProductByRevenue: null,
          }
          setBestsellersReport({ data: empty, isLoading: false, error: null })
          return empty
        }

        // Fetch all items with product info
        const { data: itemsData, error: itemsError } = await supabase
          .from('sales_transaction_items')
          .select(
            `
            product_id,
            product_name,
            product_code,
            unit_name,
            quantity,
            subtotal,
            transaction_id,
            products (
              category_id,
              categories (
                name
              )
            )
          `
          )
          .in('transaction_id', txIds)

        if (itemsError) throw new Error(itemsError.message)

        const items = (itemsData ?? []) as unknown as Array<{
          product_id: string
          product_name: string | null
          product_code: string | null
          unit_name: string | null
          quantity: number
          subtotal: number
          transaction_id: string
          products: {
            category_id: string | null
            categories: { name: string } | null
          } | null
        }>

        // Filter by category if provided
        const filteredItems =
          filters.categoryId
            ? items.filter(
                (i) => i.products?.category_id === filters.categoryId
              )
            : items

        // Aggregate by product
        const aggregated: Record<
          string,
          {
            productCode: string
            productName: string
            categoryName: string | null
            unitName: string | null
            quantitySold: number
            revenue: number
            transactionIds: Set<string>
          }
        > = {}

        for (const item of filteredItems) {
          const pid = item.product_id
          if (!aggregated[pid]) {
            aggregated[pid] = {
              productCode: item.product_code ?? '',
              productName: item.product_name ?? pid,
              categoryName: item.products?.categories?.name ?? null,
              unitName: item.unit_name,
              quantitySold: 0,
              revenue: 0,
              transactionIds: new Set(),
            }
          }
          aggregated[pid].quantitySold += item.quantity
          aggregated[pid].revenue += item.subtotal
          aggregated[pid].transactionIds.add(item.transaction_id)
        }

        const rows: BestsellersRow[] = Object.entries(aggregated)
          .map(([productId, v]) => ({
            productId,
            productCode: v.productCode,
            productName: v.productName,
            categoryName: v.categoryName,
            quantitySold: v.quantitySold,
            unitName: v.unitName,
            revenue: v.revenue,
            transactionCount: v.transactionIds.size,
          }))
          .sort((a, b) => b.quantitySold - a.quantitySold)

        const topProductByQuantity = rows[0] ?? null
        const topProductByRevenue =
          [...rows].sort((a, b) => b.revenue - a.revenue)[0] ?? null

        const result: BestsellersReportData = {
          rows,
          topProductByQuantity,
          topProductByRevenue,
        }

        setBestsellersReport({ data: result, isLoading: false, error: null })
        return result
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat laporan produk terlaris'
        console.error('[useReports] fetchBestsellersReport:', err)
        setBestsellersReport((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    []
  )

  // ── 8. Dashboard KPI ───────────────────────────────────────────────────────

  const fetchDashboardKPI = useCallback(async (): Promise<DashboardKPI> => {
    const supabase = createClient()
    setDashboardKPI((s) => ({ ...s, isLoading: true, error: null }))

    try {
      const now = new Date()
      const todayStr = isoDate(now)
      const weekRange = getCurrentWeekRange()

      // Start of current month
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const startOfMonthStr = isoDate(startOfMonth)

      // Start of previous month
      const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const startOfPrevMonthStr = isoDate(startOfPrevMonth)
      const endOfPrevMonthStr = isoDate(
        new Date(now.getFullYear(), now.getMonth(), 0)
      )

      // Run all queries in parallel
      const [
        todayResult,
        weekResult,
        monthResult,
        prevMonthResult,
        lowStockResult,
        receivablesResult,
        customersResult,
      ] =
        await Promise.all([
          // Today's sales
          supabase
            .from('sales_transactions')
            .select('total_amount')
            .eq('transaction_date', todayStr)
            .eq('status', 'completed'),

          // This week's sales
          supabase
            .from('sales_transactions')
            .select('total_amount')
            .gte('transaction_date', isoDate(weekRange.from))
            .lte('transaction_date', isoDate(weekRange.to))
            .eq('status', 'completed'),

          // This month's sales
          supabase
            .from('sales_transactions')
            .select('total_amount')
            .gte('transaction_date', startOfMonthStr)
            .lte('transaction_date', todayStr)
            .eq('status', 'completed'),

          // Previous month's sales (for growth calc)
          supabase
            .from('sales_transactions')
            .select('total_amount')
            .gte('transaction_date', startOfPrevMonthStr)
            .lte('transaction_date', endOfPrevMonthStr)
            .eq('status', 'completed'),

          // Low stock products
          supabase
            .from('products')
            .select('id, current_stock, min_stock')
            .eq('is_active', true)
            .not('min_stock', 'is', null),

          // Total receivables
          supabase
            .from('customers')
            .select('outstanding_balance')
            .eq('is_active', true)
            .gt('outstanding_balance', 0),

          supabase
            .from('customers')
            .select('id', { count: 'exact', head: true })
            .eq('is_active', true),
        ])

      // Today
      const todayRows = todayResult.data ?? []
      const todaySales = todayRows.reduce((s, r) => s + r.total_amount, 0)
      const todayTransactions = todayRows.length

      // This week
      const weekRows = weekResult.data ?? []
      const weekSales = weekRows.reduce((s, r) => s + r.total_amount, 0)
      const weekTransactions = weekRows.length

      // This month
      const monthRows = monthResult.data ?? []
      const monthSales = monthRows.reduce((s, r) => s + r.total_amount, 0)

      // Previous month
      const prevMonthRows = prevMonthResult.data ?? []
      const prevMonthSales = prevMonthRows.reduce((s, r) => s + r.total_amount, 0)

      const monthGrowthPercent =
        prevMonthSales > 0
          ? ((monthSales - prevMonthSales) / prevMonthSales) * 100
          : 0

      // Low stock
      const lowStockRows = lowStockResult.data ?? []
      const lowStockCount = lowStockRows.filter(
        (p) =>
          p.min_stock != null &&
          p.current_stock != null &&
          p.current_stock <= p.min_stock
      ).length

      // Total receivables
      const receivablesRows = receivablesResult.data ?? []
      const totalReceivables = receivablesRows.reduce(
        (s, r) => s + (r.outstanding_balance ?? 0),
        0
      )

      const totalCustomers = customersResult.count ?? 0

      const result: DashboardKPI = {
        todaySales,
        todayTransactions,
        weekSales,
        weekTransactions,
        monthSales,
        monthGrowthPercent,
        totalCustomers,
        lowStockCount,
        totalReceivables,
      }

      setDashboardKPI({ data: result, isLoading: false, error: null })
      return result
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat KPI dashboard'
      console.error('[useReports] fetchDashboardKPI:', err)
      setDashboardKPI((s) => ({ ...s, isLoading: false, error: msg }))
      throw err
    }
  }, [])

  // â”€â”€ 9. Recent sales transactions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const fetchRecentTransactions = useCallback(
    async (limit = 5): Promise<RecentTransactionRow[]> => {
      const supabase = createClient()
      setRecentTransactions((s) => ({ ...s, isLoading: true, error: null }))

      try {
        const { data, error: fetchError } = await supabase
          .from('sales_transactions')
          .select('id, invoice_number, transaction_date, customer_name, cashier_id, total_amount, payment_method, status')
          .neq('status', 'cancelled')
          .order('transaction_date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(limit)

        if (fetchError) {
          throw new Error(fetchError.message)
        }

        const rows =
          (data ?? []).map((row) => ({
            id: row.id,
            invoiceNumber: row.invoice_number,
            transactionDate: row.transaction_date,
            customerName: row.customer_name,
            cashierId: row.cashier_id,
            totalAmount: row.total_amount ?? 0,
            paymentMethod: row.payment_method,
            status: row.status,
          })) ?? []

        setRecentTransactions({ data: rows, isLoading: false, error: null })
        return rows
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat transaksi terbaru'
        console.error('[useReports] fetchRecentTransactions:', err)
        setRecentTransactions((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    [],
  )

  // â”€â”€ 10. Sales by category â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const fetchSalesCategoryBreakdown = useCallback(
    async (filters: ReportFilters): Promise<CategoryBreakdownRow[]> => {
      const supabase = createClient()
      setCategoryBreakdown((s) => ({ ...s, isLoading: true, error: null }))

      try {
        let txQuery = supabase
          .from('sales_transactions')
          .select('id')
          .neq('status', 'cancelled')

        if (filters.dateRange?.from) {
          txQuery = txQuery.gte('transaction_date', isoDate(filters.dateRange.from))
        }
        if (filters.dateRange?.to) {
          txQuery = txQuery.lte('transaction_date', isoDate(filters.dateRange.to))
        }
        if (filters.customerId) {
          txQuery = txQuery.eq('customer_id', filters.customerId)
        }
        if (filters.cashierId) {
          txQuery = txQuery.eq('cashier_id', filters.cashierId)
        }

        const { data: txData, error: txError } = await txQuery
        if (txError) throw new Error(txError.message)

        const txIds = (txData ?? []).map((row) => row.id)
        if (txIds.length === 0) {
          setCategoryBreakdown({ data: [], isLoading: false, error: null })
          return []
        }

        const { data: itemRows, error: itemError } = await supabase
          .from('sales_transaction_items')
          .select(
            `
            transaction_id,
            subtotal,
            products (
              category_id,
              categories (
                id,
                name
              )
            )
          `,
          )
          .in('transaction_id', txIds)

        if (itemError) throw new Error(itemError.message)

        const aggregate = new Map<string, CategoryBreakdownRow>()
        for (const row of itemRows ?? []) {
          const product = row.products as
            | { category_id: string | null; categories: { id: string; name: string } | null }
            | null
          const categoryId = product?.category_id ?? 'uncategorized'
          const categoryName = product?.categories?.name ?? 'Tanpa Kategori'
          const current = aggregate.get(categoryId) ?? {
            categoryId,
            categoryName,
            amount: 0,
            count: 0,
          }
          current.amount += row.subtotal ?? 0
          current.count += 1
          aggregate.set(categoryId, current)
        }

        const rows = Array.from(aggregate.values()).sort((a, b) => b.amount - a.amount)
        setCategoryBreakdown({ data: rows, isLoading: false, error: null })
        return rows
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat breakdown kategori'
        console.error('[useReports] fetchSalesCategoryBreakdown:', err)
        setCategoryBreakdown((s) => ({ ...s, isLoading: false, error: msg }))
        throw err
      }
    },
    [],
  )

  // ── Return ─────────────────────────────────────────────────────────────────

  return {
    // Sales
    salesReport,
    fetchSalesReport,

    // Purchases
    purchasesReport,
    fetchPurchasesReport,

    // Stock
    stockReport,
    fetchStockReport,

    // Profit
    profitReport,
    fetchProfitReport,

    // Receivables
    receivablesReport,
    fetchReceivablesReport,

    // Expiry
    expiryReport,
    fetchExpiryReport,

    // Bestsellers
    bestsellersReport,
    fetchBestsellersReport,

    // Dashboard KPI
    dashboardKPI,
    fetchDashboardKPI,
    recentTransactions,
    fetchRecentTransactions,
    categoryBreakdown,
    fetchSalesCategoryBreakdown,
  }
}
