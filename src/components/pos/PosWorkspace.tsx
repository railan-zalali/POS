"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { nanoid } from "nanoid"
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CreditCard,
  FileDown,
  Loader2,
  Minus,
  Package,
  Plus,
  Printer,
  Search,
  Store,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { useProducts, type ProductWithRelations } from "@/hooks/useProducts"
import { useCustomers } from "@/hooks/useCustomers"
import { useSales, type CreateSaleItemPayload } from "@/hooks/useSales"
import { useSettings } from "@/hooks/useSettings"
import { useAuthStore } from "@/stores/authStore"
import { useCartStore } from "@/stores/cartStore"
import { allocateBatches, type ProductBatch } from "@/lib/inventory/fifoFefo"
import { formatCurrency, formatNumber } from "@/lib/utils/currency"
import { formatDateTime } from "@/lib/utils/date"
import { generateInvoicePreview } from "@/lib/utils/invoice"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"

type PaymentMode = "cash" | "transfer" | "credit" | "split"
type SplitMethod = "cash" | "transfer"

interface SplitRow {
  id: string
  method: SplitMethod
  amount: string
  reference: string
}

interface ReceiptData {
  id: string
  invoiceNumber: string
  customerName?: string
  cashierName: string
  paymentMode: PaymentMode
  subtotal: number
  discount: number
  tax: number
  grandTotal: number
  amountPaid: number
  changeAmount: number
  notes?: string
  createdAt: string
  items: Array<{
    name: string
    quantity: number
    unitName: string
    unitPrice: number
    subtotal: number
  }>
}

function useDebouncedValue<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function getBaseUnit(product: ProductWithRelations) {
  return product.product_units.find((unit) => unit.is_base_unit) ?? product.product_units[0] ?? null
}

function getSellingUnits(product: ProductWithRelations) {
  const selling = product.product_units.filter((unit) => unit.is_selling_unit)
  return selling.length > 0 ? selling : getBaseUnit(product) ? [getBaseUnit(product)!] : []
}

function getDefaultSellingUnit(product: ProductWithRelations) {
  return getSellingUnits(product)[0] ?? null
}

function getUnitFactor(unit: ProductWithRelations["product_units"][number]) {
  return unit.conversion_factor || 1
}

function getUnitPrice(product: ProductWithRelations, unit: ProductWithRelations["product_units"][number]) {
  return unit.selling_price ?? product.selling_price ?? unit.purchase_price ?? product.purchase_price ?? 0
}

function getPurchasePrice(product: ProductWithRelations, unit: ProductWithRelations["product_units"][number]) {
  return unit.purchase_price ?? product.purchase_price ?? 0
}

function getProductImage(product: ProductWithRelations) {
  return product.image_urls?.[0] ?? null
}

function lineBaseQuantity(item: { quantity: number; baseQuantity?: number; unitFactor?: number }) {
  return item.baseQuantity ?? item.quantity * (item.unitFactor ?? 1)
}

function defaultSplitRows(total = 0): SplitRow[] {
  return [
    { id: nanoid(), method: "cash", amount: total > 0 ? String(total) : "", reference: "" },
    { id: nanoid(), method: "transfer", amount: "", reference: "" },
  ]
}

function buildReceiptHtml(receipt: ReceiptData, storeName: string) {
  const rows = receipt.items
    .map(
      (item) => `
      <tr>
        <td style="padding:4px 0;">
          <div style="font-size:12px;font-weight:600;">${item.name}</div>
          <div style="font-size:11px;color:#666;">${item.quantity} ${item.unitName} x ${formatCurrency(item.unitPrice)}</div>
        </td>
        <td style="padding:4px 0;text-align:right;font-size:12px;">${formatCurrency(item.subtotal)}</td>
      </tr>`,
    )
    .join("")

  return `
    <html>
      <head>
        <title>${receipt.invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 18px; color: #111; }
          .box { max-width: 420px; margin: 0 auto; }
          .center { text-align: center; }
          .sep { border-top: 1px dashed #999; margin: 10px 0; }
          table { width: 100%; border-collapse: collapse; }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="center">
            <h3 style="margin:0;">${storeName}</h3>
            <div style="font-size:12px;color:#666;">${receipt.invoiceNumber}</div>
            <div style="font-size:11px;color:#666;">${formatDateTime(receipt.createdAt)}</div>
          </div>
          <div class="sep"></div>
          <table>${rows}</table>
          <div class="sep"></div>
          <table>
            <tr><td>Subtotal</td><td style="text-align:right;">${formatCurrency(receipt.subtotal)}</td></tr>
            <tr><td>Diskon</td><td style="text-align:right;">-${formatCurrency(receipt.discount)}</td></tr>
            <tr><td>Pajak</td><td style="text-align:right;">${formatCurrency(receipt.tax)}</td></tr>
            <tr><td><strong>Total</strong></td><td style="text-align:right;"><strong>${formatCurrency(receipt.grandTotal)}</strong></td></tr>
            <tr><td>Dibayar</td><td style="text-align:right;">${formatCurrency(receipt.amountPaid)}</td></tr>
            <tr><td>Kembali</td><td style="text-align:right;">${formatCurrency(receipt.changeAmount)}</td></tr>
          </table>
        </div>
      </body>
    </html>
  `
}

export function PosWorkspace() {
  const products = useProducts()
  const customers = useCustomers()
  const sales = useSales()
  const settings = useSettings()
  const { profile } = useAuthStore()
  const cart = useCartStore()

  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedCartItemId, setSelectedCartItemId] = useState<string | null>(null)
  const [unitPickerProduct, setUnitPickerProduct] = useState<ProductWithRelations | null>(null)
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false)
  const [unitPickerOpen, setUnitPickerOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMode>("cash")
  const [cashReceived, setCashReceived] = useState("")
  const [transferReference, setTransferReference] = useState("")
  const [transferProofUrl, setTransferProofUrl] = useState("")
  const [transferProofFileName, setTransferProofFileName] = useState("")
  const [transferProofUploading, setTransferProofUploading] = useState(false)
  const [creditAmount, setCreditAmount] = useState("")
  const [splitRows, setSplitRows] = useState<SplitRow[]>(() => defaultSplitRows())
  const [draftName, setDraftName] = useState("")
  const [customerSearch, setCustomerSearch] = useState("")
  const [customerHistory, setCustomerHistory] = useState<Array<{
    id: string
    invoice_number: string
    transaction_date: string
    total_amount: number
    status?: string | null
  }>>([])
  const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false)
  const [selectedHistoryTransactionId, setSelectedHistoryTransactionId] = useState<string | null>(null)

  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const handleCheckoutRef = useRef<() => Promise<void>>(() => Promise.resolve())
  const debouncedSearch = useDebouncedValue(search, 220)

  const items = cart.items
  const drafts = cart.drafts
  const subtotal = cart.getSubtotal()
  const discountAmount = cart.getDiscountAmount()
  const taxAmount = cart.getTaxAmount(settings.taxRate, settings.taxEnabled)
  const grandTotal = cart.getTotal(settings.taxRate, settings.taxEnabled)
  const itemCount = cart.getItemCount()
  const cashReceivedDisplay = paymentMethod === "cash" && !cashReceived ? String(grandTotal) : cashReceived
  const splitHasTransfer = useMemo(
    () => splitRows.some((row) => row.method === "transfer" && (Number(row.amount) || 0) > 0),
    [splitRows],
  )
  void splitHasTransfer
  const activeProducts = products.activeProducts
  const activeCustomers = customers.activeCustomers
  const itemProductMap = useMemo(
    () => new Map(activeProducts.map((product) => [product.id, product])),
    [activeProducts],
  )
  const selectedCustomer = useMemo(
    () => activeCustomers.find((customer) => customer.id === cart.customerId) ?? null,
    [activeCustomers, cart.customerId],
  )
  useEffect(() => {
    const loadCustomerHistory = async () => {
      if (!cart.customerId) {
        setCustomerHistory([])
        setSelectedHistoryTransactionId(null)
        return
      }

      setCustomerHistoryLoading(true)
      try {
        const rows = await customers.getCustomerTransactions(cart.customerId)
        setCustomerHistory(
          rows.slice(0, 5).map((row) => ({
            id: row.id,
            invoice_number: row.invoice_number,
            transaction_date: row.transaction_date,
            total_amount: row.total_amount ?? 0,
            status: row.status,
          })),
        )
      } catch (error) {
        console.error('[PosWorkspace] loadCustomerHistory:', error)
        setCustomerHistory([])
      } finally {
        setCustomerHistoryLoading(false)
      }
    }

    void loadCustomerHistory()
  }, [cart.customerId, customers])
  const categories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>()
    for (const product of activeProducts) {
      const id = product.category_id ?? "uncategorized"
      const name = product.categories?.name ?? "Tanpa Kategori"
      map.set(id, { id, name, count: (map.get(id)?.count ?? 0) + 1 })
    }
    return [{ id: "all", name: "Semua", count: activeProducts.length }, ...Array.from(map.values())]
  }, [activeProducts])
  const filteredProducts = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    return activeProducts.filter((product) => {
      const matchesCategory = selectedCategory === "all" || product.category_id === selectedCategory
      const matchesSearch =
        term.length === 0 ||
        [product.name, product.code, product.barcode ?? "", product.description ?? "", product.categories?.name ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(term)
      return matchesCategory && matchesSearch
    })
  }, [activeProducts, debouncedSearch, selectedCategory])

  const handleAddProduct = useCallback(
    (product: ProductWithRelations) => {
      if ((product.current_stock ?? 0) <= 0) {
        toast.error(`Produk ${product.name} sedang kosong`)
        return
      }

      const sellingUnits = getSellingUnits(product)
      if (sellingUnits.length > 1) {
        setUnitPickerProduct(product)
        setUnitPickerOpen(true)
        return
      }

      const unit = getDefaultSellingUnit(product)
      if (!unit) {
        toast.error(`Satuan jual untuk ${product.name} belum tersedia`)
        return
      }

      const unitFactor = getUnitFactor(unit)
      cart.addItem({
        productId: product.id,
        productCode: product.code,
        productName: product.name,
        unitId: unit.unit_id,
        unitName: unit.units?.name ?? "Unit",
        quantity: 1,
        baseQuantity: unitFactor,
        unitFactor,
        unitPrice: getUnitPrice(product, unit),
        discountPercent: 0,
        discountAmount: 0,
        subtotal: getUnitPrice(product, unit),
        purchasePrice: getPurchasePrice(product, unit),
      })
      toast.success(`${product.name} ditambahkan ke keranjang`)
    },
    [cart],
  )

  const handlePickUnit = useCallback(
    (product: ProductWithRelations, unit: ProductWithRelations["product_units"][number]) => {
      const unitFactor = getUnitFactor(unit)
      cart.addItem({
        productId: product.id,
        productCode: product.code,
        productName: product.name,
        unitId: unit.unit_id,
        unitName: unit.units?.name ?? "Unit",
        quantity: 1,
        baseQuantity: unitFactor,
        unitFactor,
        unitPrice: getUnitPrice(product, unit),
        discountPercent: 0,
        discountAmount: 0,
        subtotal: getUnitPrice(product, unit),
        purchasePrice: getPurchasePrice(product, unit),
      })
      setUnitPickerOpen(false)
      setUnitPickerProduct(null)
      toast.success(`${product.name} ditambahkan ke keranjang`)
    },
    [cart],
  )

  const handleReuseTransaction = useCallback(
    async (transactionId: string) => {
      setSelectedHistoryTransactionId(transactionId)
      try {
        const sale = await sales.getSale(transactionId)
        if (!sale) {
          toast.error("Detail transaksi tidak ditemukan")
          return
        }

        for (const item of sale.sales_transaction_items) {
          const quantity = Number(item.quantity ?? 0)
          const product = itemProductMap.get(item.product_id)
          const unit = product?.product_units.find((row) => row.unit_id === item.unit_id) ?? null
          const unitFactor = unit ? getUnitFactor(unit) : 1
          cart.addItem({
            productId: item.product_id,
            productCode: item.product_code ?? "",
            productName: item.product_name ?? "Produk",
            unitId: item.unit_id ?? "",
            unitName: unit?.units?.name ?? item.unit_name ?? "Unit",
            quantity,
            baseQuantity: quantity * unitFactor,
            unitFactor,
            unitPrice: Number(item.unit_price ?? 0),
            discountPercent: Number(item.discount_percent ?? 0),
            discountAmount: Number(item.discount_amount ?? 0),
            subtotal: Number(item.subtotal ?? 0),
            purchasePrice: Number(item.purchase_price ?? 0),
          })
        }

        toast.success("Item transaksi lama ditambahkan ke keranjang")
      } catch (error) {
        console.error("[PosWorkspace] handleReuseTransaction:", error)
        toast.error("Gagal memuat transaksi lama")
      } finally {
        setSelectedHistoryTransactionId(null)
      }
    },
    [cart, itemProductMap, sales],
  )

  const handleTransferProofChange = useCallback(
    async (file: File | null) => {
      if (!file) {
        setTransferProofUrl("")
        setTransferProofFileName("")
        return
      }

      if (!profile?.id) {
        toast.error("Profil kasir belum siap")
        return
      }

      if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
        toast.error("Bukti transfer harus berupa gambar atau PDF")
        return
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error("Ukuran bukti transfer maksimal 5MB")
        return
      }

      setTransferProofUploading(true)
      setTransferProofFileName(file.name)

      try {
        const supabase = createClient()
        const ext = file.name.split(".").pop() ?? "dat"
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        const path = `${profile.id}/sales/transfer/${fileName}`

        const { error } = await supabase.storage.from("receipts").upload(path, file, {
          upsert: false,
        })

        if (error) {
          throw new Error(error.message)
        }

        setTransferProofUrl(path)
        toast.success("Bukti transfer berhasil diunggah")
      } catch (error) {
        console.error("[PosWorkspace] upload transfer proof:", error)
        const message = error instanceof Error ? error.message : "Gagal mengunggah bukti transfer"
        toast.error(message)
        setTransferProofUrl("")
        setTransferProofFileName("")
      } finally {
        setTransferProofUploading(false)
      }
    },
    [profile?.id],
  )

  const handleSaveDraft = useCallback(() => {
    if (items.length === 0) {
      toast.error("Keranjang masih kosong")
      return
    }
    cart.saveDraft(draftName.trim() || undefined)
    setDraftName("")
    toast.success("Draft tersimpan")
  }, [cart, draftName, items.length])

  const handleResetSale = useCallback(() => {
    cart.clearCart()
    setCashReceived("")
    setTransferReference("")
    setTransferProofUrl("")
    setTransferProofFileName("")
    setTransferProofUploading(false)
    setCreditAmount("")
    setSplitRows(defaultSplitRows())
    setDraftName("")
    setPaymentMethod("cash")
    setSelectedCartItemId(null)
    toast.success("Transaksi baru siap")
  }, [cart])

  const handlePrintReceipt = useCallback(
    (receipt: ReceiptData) => {
      if (typeof window === "undefined") return
      const win = window.open("", "_blank", "width=420,height=720")
      if (!win) {
        toast.error("Browser memblokir jendela print")
        return
      }
      win.document.write(buildReceiptHtml(receipt, settings.storeName))
      win.document.close()
      win.focus()
      setTimeout(() => win.print(), 250)
    },
    [settings.storeName],
  )

  const handleCheckout = useCallback(async () => {
    if (items.length === 0) {
      toast.error("Keranjang masih kosong")
      return
    }
    if (!profile?.id) {
      toast.error("Profil kasir belum siap")
      return
    }
    if (paymentMethod === "credit" && !cart.customerId) {
      toast.error("Pelanggan wajib dipilih untuk transaksi kredit")
      return
    }

    const supabase = createClient()
    const productIds = Array.from(new Set(items.map((item) => item.productId)))
    const { data: batchRows, error: batchError } = await supabase
      .from("product_batches")
      .select("id, product_id, batch_number, received_date, expire_date, purchase_price, remaining_qty, status")
      .in("product_id", productIds)
      .order("received_date", { ascending: true })

    if (batchError) {
      toast.error(batchError.message)
      return
    }

    const batchMap = new Map<string, ProductBatch[]>()
    for (const row of batchRows ?? []) {
      const list = batchMap.get(row.product_id) ?? []
      list.push({
        id: row.id,
        batch_number: row.batch_number,
        received_date: row.received_date,
        expire_date: row.expire_date,
        purchase_price: row.purchase_price,
        remaining_qty: row.remaining_qty,
        status: row.status ?? "active",
      })
      batchMap.set(row.product_id, list)
    }

    const saleItems: CreateSaleItemPayload[] = []
    for (const item of items) {
      const product = itemProductMap.get(item.productId)
      if (!product) {
        toast.error(`Produk ${item.productName} tidak ditemukan`)
        return
      }

      const baseQuantity = lineBaseQuantity(item)
      const availableStock = product.current_stock ?? 0
      if (baseQuantity > availableStock) {
        toast.error(
          `Stok ${product.name} tidak cukup. Tersedia ${formatNumber(availableStock)}, dibutuhkan ${formatNumber(baseQuantity)}`,
        )
        return
      }

      const batches = batchMap.get(product.id) ?? []
      const allocation =
        batches.length > 0
          ? allocateBatches(batches, baseQuantity, settings.defaultStockMethod)
          : {
              allocations: [],
              totalAllocated: baseQuantity,
              isFulfilled: true,
              shortfall: 0,
              averagePurchasePrice: item.purchasePrice,
            }

      if (!allocation.isFulfilled) {
        toast.error(`Stok batch ${product.name} tidak cukup`)
        return
      }

      saleItems.push({
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode,
        unitId: item.unitId,
        unitName: item.unitName,
        quantity: item.quantity,
        baseQuantity,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        discountAmount: item.discountAmount,
        purchasePrice: item.purchasePrice,
        subtotal: item.subtotal,
        batchAllocations: allocation.allocations.map((allocationItem) => ({
          batchId: allocationItem.batchId,
          quantityTaken: allocationItem.quantityTaken,
        })),
      })
    }

    const amountPaid =
      paymentMethod === "cash"
        ? Number(cashReceived) || grandTotal
        : paymentMethod === "transfer"
          ? grandTotal
          : paymentMethod === "credit"
            ? Number(creditAmount) || grandTotal
            : grandTotal
    const changeAmount = paymentMethod === "cash" ? Math.max(0, amountPaid - grandTotal) : 0

    if (paymentMethod === "cash" && amountPaid < grandTotal) {
      toast.error("Uang tunai belum mencukupi")
      return
    }
    if ((paymentMethod === "transfer" || (paymentMethod === "split" && splitHasTransfer)) && transferProofUploading) {
      toast.error("Bukti transfer sedang diunggah, mohon tunggu")
      return
    }
    if (paymentMethod === "transfer" && !transferReference.trim()) {
      toast.error("Referensi transfer wajib diisi")
      return
    }
    if (paymentMethod === "transfer" && !transferProofUrl.trim()) {
      toast.error("Bukti transfer wajib diunggah")
      return
    }
    if (paymentMethod === "credit") {
      const creditCheck = await customers.checkCreditLimit(
        cart.customerId!,
        Number(creditAmount) || grandTotal,
      )
      if (!creditCheck.allowed) {
        toast.error(creditCheck.message ?? "Batas kredit tidak mencukupi")
        return
      }
    }
    if (paymentMethod === "split") {
      const totalSplit = splitRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0)
      const hasPositive = splitRows.some((row) => (Number(row.amount) || 0) > 0)
      if (!hasPositive) {
        toast.error("Minimal 1 baris split payment harus diisi")
        return
      }
      if (splitRows.some((row) => (Number(row.amount) || 0) < 0)) {
        toast.error("Nominal split payment tidak boleh negatif")
        return
      }
      if (Math.abs(totalSplit - grandTotal) > 0.01) {
        toast.error("Total split payment harus sama dengan grand total")
        return
      }
      if (splitRows.some((row) => row.method === "transfer" && row.amount && !row.reference.trim())) {
        toast.error("Referensi transfer pada split payment wajib diisi")
        return
      }
      if (splitHasTransfer && !transferProofUrl.trim()) {
        toast.error("Bukti transfer wajib diunggah untuk split transfer")
        return
      }
    }

    const result = await sales.createSale({
      customerId: cart.customerId ?? undefined,
      customerName: cart.customerName ?? selectedCustomer?.name ?? undefined,
      items: saleItems,
      subtotal,
      discountTotal: discountAmount,
      taxAmount,
      grandTotal,
      paymentMethod,
      amountPaid,
      changeAmount,
      paymentReference: paymentMethod === "transfer" ? transferReference.trim() : undefined,
      paymentProofUrl:
        paymentMethod === "transfer" || (paymentMethod === "split" && splitHasTransfer)
          ? transferProofUrl || undefined
          : undefined,
      dpAmount: paymentMethod === "credit" ? 0 : undefined,
      creditAmount: paymentMethod === "credit" ? Number(creditAmount) || grandTotal : undefined,
      splitPayments:
        paymentMethod === "split"
          ? splitRows
              .filter((row) => Number(row.amount) > 0)
              .map((row) => ({
                method: row.method,
                amount: Number(row.amount),
                reference: row.reference.trim() || undefined,
                proofUrl: row.method === "transfer" ? transferProofUrl || undefined : undefined,
              }))
          : undefined,
      cashierId: profile.id,
      notes: cart.notes?.trim() || undefined,
    })

    if (!result) {
      toast.error(sales.error ?? "Gagal menyimpan transaksi")
      return
    }

    const receipt: ReceiptData = {
      id: result.id,
      invoiceNumber: result.invoiceNumber,
      customerName: cart.customerName ?? selectedCustomer?.name ?? undefined,
      cashierName: profile.full_name,
      paymentMode: paymentMethod,
      subtotal,
      discount: discountAmount,
      tax: taxAmount,
      grandTotal,
      amountPaid,
      changeAmount,
      notes: cart.notes ?? undefined,
      createdAt: new Date().toISOString(),
      items: saleItems.map((item) => ({
        name: item.productName,
        quantity: item.quantity,
        unitName: item.unitName,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
    }

    setReceiptData(receipt)
    setReceiptOpen(true)
    cart.clearCart()
    setCashReceived("")
    setTransferReference("")
    setTransferProofUrl("")
    setTransferProofFileName("")
    setTransferProofUploading(false)
    setCreditAmount("")
    setSplitRows(defaultSplitRows())
    setDraftName("")
    setPaymentMethod("cash")
    setSelectedCartItemId(null)
    toast.success(`Transaksi ${result.invoiceNumber} berhasil disimpan`)

    if (settings.receiptPrintAuto) {
      setTimeout(() => handlePrintReceipt(receipt), 250)
    }
  }, [
    cart,
    cashReceived,
    customers,
    discountAmount,
    grandTotal,
    handlePrintReceipt,
    itemProductMap,
    items,
    paymentMethod,
    profile,
    sales,
    selectedCustomer?.name,
    settings.defaultStockMethod,
    settings.receiptPrintAuto,
    splitRows,
    subtotal,
    taxAmount,
    transferReference,
    transferProofUrl,
    transferProofUploading,
    splitHasTransfer,
    creditAmount,
  ])

  useEffect(() => {
    handleCheckoutRef.current = handleCheckout
  }, [handleCheckout])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F1") {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
      if (event.key === "F10") {
        event.preventDefault()
        void handleCheckoutRef.current()
      }
      if (event.key === "Delete" && selectedCartItemId) {
        event.preventDefault()
        cart.removeItem(selectedCartItemId)
        setSelectedCartItemId(null)
      }
      if (event.key === "Escape") {
        setSelectedCartItemId(null)
        setCustomerPickerOpen(false)
        setUnitPickerOpen(false)
        setReceiptOpen(false)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [cart, selectedCartItemId])

  const receiptInvoicePreview = generateInvoicePreview(settings.invoicePrefix, 1)

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-border bg-gradient-to-br from-emerald-50 via-background to-amber-50 p-6 shadow-sm dark:from-emerald-950/20 dark:via-background dark:to-amber-950/20">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Badge variant="outline" className="w-fit gap-1.5">
              <Store className="h-3.5 w-3.5" />
              Sprint 3 - POS
            </Badge>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Point of Sale</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Cari produk, pilih satuan, kelola keranjang, dan selesaikan transaksi dalam satu layar kasir.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCustomerPickerOpen(true)}>
              <Search className="mr-2 h-4 w-4" />Pelanggan
            </Button>
            <Button variant="outline" onClick={handleSaveDraft} disabled={items.length === 0}>
              <Bookmark className="mr-2 h-4 w-4" />Draft
            </Button>
            <Button asChild variant="secondary">
              <Link href="/sales">Riwayat</Link>
            </Button>
            <Button onClick={() => void handleCheckout()} disabled={sales.isLoading || items.length === 0}>
              {sales.isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CreditCard className="mr-2 h-4 w-4" />}
              Bayar
            </Button>
          </div>
        </div>
      </div>

      {(products.error || customers.error || sales.error) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Ada kendala data</AlertTitle>
          <AlertDescription>{products.error || customers.error || sales.error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr_0.95fr]">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Produk</CardTitle>
            <CardDescription>F1 untuk fokus pencarian.</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-11 pl-9"
                  placeholder="Cari produk..."
                />
              </div>
              <ScrollArea className="w-full">
                <div className="flex gap-2 pb-1">
                  {categories.map((category) => (
                    <Button
                      key={category.id}
                      type="button"
                      variant={selectedCategory === category.id ? "default" : "outline"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => setSelectedCategory(category.id)}
                    >
                      {category.name}
                      <span className="ml-2 rounded-full bg-background/20 px-1.5 py-0.5 text-[10px] font-semibold">
                        {category.count}
                      </span>
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <ScrollArea className="mt-4 h-[calc(100vh-24rem)]">
              {products.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-56 animate-pulse rounded-2xl border border-border bg-muted/30" />
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="flex min-h-[24rem] flex-col items-center justify-center gap-3 text-center">
                  <Package className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Produk tidak ditemukan.</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {filteredProducts.map((product) => {
                    const baseUnit = getBaseUnit(product)
                    const sellingUnits = getSellingUnits(product)
                    const defaultUnit = getDefaultSellingUnit(product)
                    const priceUnit = defaultUnit ?? baseUnit ?? product.product_units[0] ?? null
                    const stock = product.current_stock ?? 0
                    const image = getProductImage(product)
                    const lowStock = product.min_stock != null && stock <= product.min_stock

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleAddProduct(product)}
                        className={cn(
                          "overflow-hidden rounded-2xl border border-border bg-card text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
                          stock <= 0 && "opacity-80",
                        )}
                      >
                        <div className="relative aspect-[4/3] bg-gradient-to-br from-emerald-50 to-amber-50 dark:from-emerald-950/20 dark:to-amber-950/20">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={image} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Package className="h-10 w-10 text-emerald-600/70" />
                            </div>
                          )}
                          <div className="absolute left-3 top-3 flex gap-2">
                            {lowStock && <Badge variant="destructive">Stok menipis</Badge>}
                            {stock <= 0 && <Badge variant="secondary">Habis</Badge>}
                          </div>
                        </div>
                        <div className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="line-clamp-2 font-semibold">{product.name}</h3>
                              <p className="text-xs text-muted-foreground">{product.categories?.name ?? "Tanpa kategori"}</p>
                            </div>
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {product.code}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-xl bg-muted/40 p-2">
                              <p className="text-muted-foreground">Harga</p>
                              <p className="font-semibold">
                                {priceUnit ? formatCurrency(getUnitPrice(product, priceUnit)) : "-"}
                              </p>
                            </div>
                            <div className="rounded-xl bg-muted/40 p-2">
                              <p className="text-muted-foreground">Stok</p>
                              <p className={cn("font-semibold", stock <= 0 && "text-destructive")}>
                                {formatNumber(stock)}{" "}
                                <span className="text-[11px] text-muted-foreground">
                                  {baseUnit?.units?.name ?? "unit"}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {sellingUnits.length > 1 && <Badge variant="outline">Multi-satuan</Badge>}
                            {defaultUnit && (
                              <Badge variant="secondary">
                                {defaultUnit.units?.name ?? "Unit"}
                                {defaultUnit.conversion_factor !== 1 ? ` x${defaultUnit.conversion_factor}` : ""}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {stock > 0 ? "Klik untuk tambah" : "Stok kosong"}
                            </span>
                            <Button
                              size="sm"
                              disabled={stock <= 0}
                              onClick={(event) => {
                                event.stopPropagation()
                                handleAddProduct(product)
                              }}
                            >
                              <Plus className="mr-1 h-4 w-4" />
                              Tambah
                            </Button>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Keranjang</CardTitle>
            <CardDescription>Edit qty, harga, dan diskon.</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <ScrollArea className="h-[28rem]">
              {items.length === 0 ? (
                <div className="flex min-h-[28rem] items-center justify-center text-sm text-muted-foreground">
                  Keranjang masih kosong
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => {
                    const baseQty = lineBaseQuantity(item)
                    const product = itemProductMap.get(item.productId)

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedCartItemId(item.id)}
                        className={cn(
                          "cursor-pointer rounded-2xl border p-3 transition",
                          selectedCartItemId === item.id
                            ? "border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20"
                            : "hover:bg-muted/20",
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                            {getProductImage(product as ProductWithRelations) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={getProductImage(product as ProductWithRelations) ?? undefined}
                                alt={item.productName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center">
                                <Package className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{item.productName}</p>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  {item.productCode}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  cart.removeItem(item.id)
                                  if (selectedCartItemId === item.id) setSelectedCartItemId(null)
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>

                            <div className="flex flex-wrap gap-2 text-xs">
                              <Badge variant="secondary">{item.unitName}</Badge>
                              {item.unitFactor && item.unitFactor !== 1 && (
                              <Badge variant="outline">x{formatNumber(item.unitFactor)}</Badge>
                              )}
                              <Badge variant="outline">Base {formatNumber(baseQty)}</Badge>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div className="space-y-1">
                                <Label className="text-[11px] text-muted-foreground">Qty</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={item.quantity}
                                  onChange={(e) => cart.updateQuantity(item.id, Number(e.target.value) || 0)}
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[11px] text-muted-foreground">Harga</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={item.unitPrice}
                                  onChange={(e) => cart.updatePrice(item.id, Number(e.target.value) || 0)}
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[11px] text-muted-foreground">Diskon %</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={item.discountPercent}
                                  onChange={(e) =>
                                    cart.updateDiscount(item.id, Number(e.target.value) || 0, 0)
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-[11px] text-muted-foreground">Subtotal</p>
                                <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                                  {formatCurrency(item.subtotal)}
                                </p>
                              </div>
                              <div className="flex gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-xs"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    cart.updateQuantity(item.id, Math.max(0, item.quantity - 1))
                                  }}
                                >
                                  <Minus className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-xs"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    cart.updateQuantity(item.id, item.quantity + 1)
                                  }}
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>

            <div className="mt-4 rounded-2xl bg-muted/30 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Diskon</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Pajak {settings.taxEnabled ? `(${settings.taxLabel} ${settings.taxRate}%)` : ""}
                </span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <Separator className="my-3" />
              <div className="flex items-center justify-between text-base font-semibold">
                <span>Grand Total</span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Pembayaran</CardTitle>
            <CardDescription>Pelanggan, metode bayar, draft, dan checkout.</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="rounded-2xl border border-border bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Pelanggan</p>
                  <p className="mt-1 font-semibold">{cart.customerName ?? selectedCustomer?.name ?? "Walk-in"}</p>
                  {selectedCustomer && (
                    <p className="text-xs text-muted-foreground">
                      Sisa kredit:{" "}
                      {formatCurrency(
                        Math.max(
                          0,
                          (selectedCustomer.credit_limit ?? 0) - (selectedCustomer.outstanding_balance ?? 0),
                        ),
                      )}
                    </p>
                  )}
                </div>
                <Button variant="outline" size="sm" onClick={() => setCustomerPickerOpen(true)}>
                  <Search className="mr-2 h-4 w-4" />
                  Pilih
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-3 rounded-2xl border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Riwayat pembelian pelanggan</p>
                  <p className="text-xs text-muted-foreground">5 transaksi terakhir untuk dipakai ulang.</p>
                </div>
                {customerHistoryLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
              {customerHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {cart.customerId ? "Belum ada transaksi sebelumnya." : "Pilih pelanggan untuk melihat riwayat."}
                </p>
              ) : (
                <div className="space-y-2">
                  {customerHistory.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{transaction.invoice_number}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(transaction.transaction_date)} • {formatCurrency(transaction.total_amount)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleReuseTransaction(transaction.id)}
                        disabled={selectedHistoryTransactionId === transaction.id}
                      >
                        {selectedHistoryTransactionId === transaction.id ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <ArrowRight className="mr-2 h-4 w-4" />
                        )}
                        Tambah ke keranjang
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Tabs value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentMode)}>
            <TabsList className="grid grid-cols-2 sm:grid-cols-4">
                <TabsTrigger value="cash">Cash</TabsTrigger>
                <TabsTrigger value="transfer">Transfer</TabsTrigger>
                <TabsTrigger value="credit">Kredit</TabsTrigger>
                <TabsTrigger value="split">Split</TabsTrigger>
              </TabsList>

              <TabsContent value="cash" className="space-y-3">
                <div className="space-y-2">
                  <Label>Uang diterima</Label>
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    value={cashReceivedDisplay}
                    onChange={(e) => setCashReceived(e.target.value)}
                  />
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Kembalian</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {formatCurrency(Math.max(0, (Number(cashReceivedDisplay) || grandTotal) - grandTotal))}
                    </span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="transfer" className="space-y-3">
                <div className="space-y-2">
                  <Label>Referensi transfer</Label>
                  <Input
                    value={transferReference}
                    onChange={(e) => setTransferReference(e.target.value)}
                    placeholder="No. referensi / rekening"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Bukti transfer</Label>
                  <Input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      void handleTransferProofChange(e.target.files?.[0] ?? null)
                      e.target.value = ""
                    }}
                    disabled={transferProofUploading}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate">
                      {transferProofFileName
                        ? transferProofUploading
                          ? "Mengunggah bukti..."
                          : `File: ${transferProofFileName}`
                        : "Wajib untuk pembayaran transfer"}
                    </span>
                    {transferProofFileName && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleTransferProofChange(null)}
                        disabled={transferProofUploading}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="credit" className="space-y-3">
                <div className="space-y-2">
                  <Label>Jumlah kredit</Label>
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                  />
                </div>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Kredit penuh</AlertTitle>
                  <AlertDescription>Transaksi kredit butuh pelanggan terpilih.</AlertDescription>
                </Alert>
              </TabsContent>

              <TabsContent value="split" className="space-y-3">
                <div className="space-y-2">
                  {splitRows.map((row) => (
                    <div key={row.id} className="grid gap-2 md:grid-cols-[110px_1fr_1fr_auto]">
                      <Select
                        value={row.method}
                        onValueChange={(value) =>
                          setSplitRows((prev) =>
                            prev.map((current) =>
                              current.id === row.id
                                ? { ...current, method: value as SplitMethod }
                                : current,
                            ),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="transfer">Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        value={row.amount}
                        onChange={(e) =>
                          setSplitRows((prev) =>
                            prev.map((current) =>
                              current.id === row.id
                                ? { ...current, amount: e.target.value }
                                : current,
                            ),
                          )
                        }
                        placeholder="Nominal"
                      />
                      <Input
                        value={row.reference}
                        onChange={(e) =>
                          setSplitRows((prev) =>
                            prev.map((current) =>
                              current.id === row.id
                                ? { ...current, reference: e.target.value }
                                : current,
                            ),
                          )
                        }
                        placeholder="Referensi"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setSplitRows((prev) => prev.filter((current) => current.id !== row.id))}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() =>
                      setSplitRows((prev) => [
                        ...prev,
                        { id: nanoid(), method: "cash", amount: "", reference: "" },
                      ])
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Tambah baris
                  </Button>
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Total split</span>
                    <span>{formatCurrency(splitRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0))}</span>
                  </div>
                </div>

                {(splitHasTransfer || transferProofFileName) && (
                  <div className="space-y-2">
                    <Label>Bukti transfer</Label>
                    <Input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        void handleTransferProofChange(e.target.files?.[0] ?? null)
                        e.target.value = ""
                      }}
                      disabled={transferProofUploading}
                    />
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">
                        {transferProofFileName
                          ? transferProofUploading
                            ? "Mengunggah bukti..."
                            : `File: ${transferProofFileName}`
                          : "Wajib untuk split transfer"}
                      </span>
                      {transferProofFileName && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleTransferProofChange(null)}
                          disabled={transferProofUploading}
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <Separator className="my-4" />

            <div className="space-y-2">
              <Label>Catatan</Label>
              <Textarea
                value={cart.notes ?? ""}
                onChange={(e) => cart.setNotes(e.target.value)}
                placeholder="Catatan transaksi"
                className="min-h-[90px]"
              />
            </div>
            <div className="space-y-2">
              <Label>Nama draft</Label>
              <Input value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Opsional" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleSaveDraft} disabled={items.length === 0}>
                <Bookmark className="mr-2 h-4 w-4" />
                Simpan
              </Button>
              <Button variant="outline" className="flex-1" onClick={handleResetSale}>
                <Trash2 className="mr-2 h-4 w-4" />
                Baru
              </Button>
            </div>

            <div className="rounded-2xl border border-border bg-muted/20 p-4 text-sm mt-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Invoice preview</span>
                <span className="font-mono text-xs">{receiptInvoicePreview}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-muted-foreground">Total item</span>
                <span>{itemCount}</span>
              </div>
              <Button className="mt-4 w-full" size="lg" onClick={() => void handleCheckout()} disabled={items.length === 0 || sales.isLoading}>
                {sales.isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
                Selesaikan transaksi
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                F1 cari produk, F10 bayar, Del hapus item, Esc tutup panel.
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Draft aktif</p>
                <Badge variant="outline">{drafts.length}</Badge>
              </div>
              {drafts.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada draft transaksi.</p>
              ) : (
                <ScrollArea className="max-h-48 pr-2">
                  <div className="space-y-2">
                    {drafts.map((draft) => (
                      <div
                        key={draft.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {draft.draftName ?? "Draft tanpa nama"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {draft.items.length} item • {formatDateTime(draft.updatedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => {
                              cart.loadDraft(draft.id)
                              setPaymentMethod("cash")
                              setCashReceived("")
                              setTransferReference("")
                              setTransferProofUrl("")
                              setTransferProofFileName("")
                              setTransferProofUploading(false)
                              setCreditAmount("")
                              setSplitRows(defaultSplitRows())
                              toast.success("Draft dimuat")
                            }}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => {
                              cart.deleteDraft(draft.id)
                              toast.success("Draft dihapus")
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={unitPickerOpen} onOpenChange={setUnitPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pilih satuan</DialogTitle>
            <DialogDescription>
              {unitPickerProduct?.name ?? "Produk"} punya beberapa satuan jual. Pilih satu sebelum masuk keranjang.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {unitPickerProduct &&
              getSellingUnits(unitPickerProduct).map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => handlePickUnit(unitPickerProduct, unit)}
                  className="rounded-2xl border border-border bg-muted/20 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
                >
                  <p className="font-semibold">{unit.units?.name ?? "Unit"}</p>
                  <p className="text-xs text-muted-foreground">
                    {unit.conversion_factor !== 1 ? `x${formatNumber(unit.conversion_factor)}` : "x1"} • {formatCurrency(getUnitPrice(unitPickerProduct, unit))}
                  </p>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={customerPickerOpen} onOpenChange={setCustomerPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pilih pelanggan</DialogTitle>
            <DialogDescription>Cari pelanggan lalu klik untuk menghubungkan ke transaksi.</DialogDescription>
          </DialogHeader>
          <Command className="rounded-2xl border border-border">
            <CommandInput placeholder="Cari pelanggan..." value={customerSearch} onValueChange={setCustomerSearch} />
            <CommandList>
              <CommandEmpty>{customers.isLoading ? "Memuat pelanggan..." : "Pelanggan tidak ditemukan"}</CommandEmpty>
              <CommandGroup heading="Pelanggan aktif">
                {activeCustomers
                  .filter((customer) => {
                    const term = customerSearch.trim().toLowerCase()
                    if (!term) return true
                    return [customer.name, customer.code, customer.phone ?? "", customer.email ?? "", customer.nik ?? ""].join(" ").toLowerCase().includes(term)
                  })
                  .slice(0, 20)
                  .map((customer) => (
                    <CommandItem
                      key={customer.id}
                      value={customer.name}
                      onSelect={() => {
                        cart.setCustomer(customer.id, customer.name)
                        setCustomerPickerOpen(false)
                        setCustomerSearch("")
                        toast.success(`Pelanggan dipilih: ${customer.name}`)
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {customer.code ?? "-"} • {customer.phone ?? "-"}
                          </p>
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                          <p>Sisa kredit</p>
                          <p className="font-medium">
                            {formatCurrency(Math.max(0, (customer.credit_limit ?? 0) - (customer.outstanding_balance ?? 0)))}
                          </p>
                        </div>
                      </div>
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Receipt Preview</DialogTitle>
            <DialogDescription>Tinjau transaksi sebelum dicetak atau dibuka detailnya.</DialogDescription>
          </DialogHeader>
          {receiptData && (
            <div className="space-y-4 rounded-2xl border border-border bg-muted/20 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">{settings.storeName}</p>
                  <p className="text-sm text-muted-foreground">{receiptData.invoiceNumber}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(receiptData.createdAt)}</p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {receiptData.paymentMode}
                </Badge>
              </div>
              <Separator />
              <div className="space-y-2">
                {receiptData.items.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="flex items-start justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} {item.unitName} x {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                    <p className="font-medium">{formatCurrency(item.subtotal)}</p>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-1 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(receiptData.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Diskon</span>
                  <span>-{formatCurrency(receiptData.discount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Pajak</span>
                  <span>{formatCurrency(receiptData.tax)}</span>
                </div>
                <div className="flex items-center justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(receiptData.grandTotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Dibayar</span>
                  <span>{formatCurrency(receiptData.amountPaid)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Kembali</span>
                  <span>{formatCurrency(receiptData.changeAmount)}</span>
                </div>
              </div>
              {settings.receiptFooterText && (
                <>
                  <Separator />
                  <p className="text-center text-xs text-muted-foreground">{settings.receiptFooterText}</p>
                </>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => receiptData && handlePrintReceipt(receiptData)}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" asChild disabled={!receiptData}>
              <Link href={`/sales/${receiptData?.id ?? ""}`}>
                <FileDown className="mr-2 h-4 w-4" />
                Detail
              </Link>
            </Button>
            <Button
              onClick={() => {
                setReceiptOpen(false)
                handleResetSale()
              }}
            >
              Transaksi Baru
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
