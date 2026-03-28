'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { toast } from 'sonner'
import {
  Loader2,
  Plus,
  Trash2,
  Package,
  Users,
  Wand2,
  Info,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useProducts } from '@/hooks/useProducts'
import { useCategories } from '@/hooks/useCategories'
import { useUnits, type Unit } from '@/hooks/useUnits'
import { useSuppliers, type Supplier } from '@/hooks/useSuppliers'
import {
  CurrencyInput,
  ImageUpload,
  EmptyState,
  FormSkeleton,
} from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProductFormProps {
  productId?: string
  onSuccess?: (id: string) => void
  onCancel?: () => void
}

export interface ProductUnitRow {
  tempId: string
  id?: string
  unit_id: string
  unit_name: string
  conversion_factor: number
  is_base_unit: boolean
  is_selling_unit: boolean
  is_purchase_unit: boolean
  purchase_price: number
  selling_price: number
}

export interface ProductSupplierRow {
  supplier_id: string
  supplier_name: string
  is_primary: boolean
  purchase_price: number
  supplier_product_code: string
}

// Supabase join shape (internal)
type RawProductUnit = {
  id: string
  unit_id: string
  conversion_factor: number
  is_base_unit: boolean | null
  is_selling_unit: boolean | null
  is_purchase_unit: boolean | null
  purchase_price: number | null
  selling_price: number | null
  units: { name: string; symbol: string } | null
}

type RawProductSupplier = {
  id: string
  supplier_id: string
  is_primary: boolean | null
  purchase_price: number | null
  supplier_product_code: string | null
  suppliers: { name: string } | null
}

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const productSchema = z.object({
  // Tab 1: Info Dasar
  code: z
    .string()
    .min(1, 'Kode produk wajib diisi')
    .max(20, 'Kode maksimal 20 karakter'),
  name: z
    .string()
    .min(1, 'Nama produk wajib diisi')
    .max(200, 'Nama maksimal 200 karakter'),
  description: z.string().optional(),
  category_id: z.string().optional(),
  barcode: z.string().optional(),
  is_active: z.boolean(),

  // Tab 2: Harga & Stok
  base_unit_id: z.string().optional(),
  purchase_price: z.number().min(0, 'Harga tidak boleh negatif'),
  selling_price: z.number().min(0, 'Harga tidak boleh negatif'),
  current_stock: z.number().min(0, 'Stok tidak boleh negatif'),
  min_stock: z.number().min(0, 'Stok minimum tidak boleh negatif'),
  notes: z.string().optional(),
})

type ProductFormValues = z.infer<typeof productSchema>

// ─── UnitManagerSection ───────────────────────────────────────────────────────

interface UnitManagerSectionProps {
  units: ProductUnitRow[]
  setUnits: React.Dispatch<React.SetStateAction<ProductUnitRow[]>>
  activeUnits: Unit[]
}

function UnitManagerSection({
  units,
  setUnits,
  activeUnits,
}: UnitManagerSectionProps) {
  const addUnit = () => {
    const newRow: ProductUnitRow = {
      tempId: nanoid(),
      unit_id: '',
      unit_name: '',
      conversion_factor: 1,
      is_base_unit: units.length === 0,
      is_selling_unit: true,
      is_purchase_unit: true,
      purchase_price: 0,
      selling_price: 0,
    }
    setUnits((prev) => [...prev, newRow])
  }

  const removeUnit = (tempId: string) => {
    setUnits((prev) => prev.filter((u) => u.tempId !== tempId))
  }

  const updateUnit = (tempId: string, updates: Partial<ProductUnitRow>) => {
    setUnits((prev) =>
      prev.map((u) => (u.tempId === tempId ? { ...u, ...updates } : u)),
    )
  }

  const setBaseUnit = (tempId: string) => {
    setUnits((prev) =>
      prev.map((u) => ({ ...u, is_base_unit: u.tempId === tempId })),
    )
  }

  const usedUnitIds = units.map((u) => u.unit_id).filter(Boolean)

  return (
    <div className="space-y-4 py-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Satuan Konversi</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Kelola satuan produk dan faktor konversinya
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addUnit}
        >
          <Plus className="h-3.5 w-3.5 mr-1.5" />
          Tambah Satuan
        </Button>
      </div>

      {units.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Belum ada satuan"
          description="Tambah minimal 1 satuan untuk produk ini. Gunakan tombol di atas."
        />
      ) : (
        <div className="space-y-3">
          {/* Desktop column headers */}
          <div className="hidden xl:grid xl:grid-cols-[1fr_120px_72px_72px_72px_160px_160px_40px] gap-2 px-3 text-xs font-medium text-muted-foreground">
            <span>Satuan</span>
            <span>Konversi</span>
            <span className="text-center">Dasar</span>
            <span className="text-center">Dijual</span>
            <span className="text-center">Dibeli</span>
            <span>Harga Beli</span>
            <span>Harga Jual</span>
            <span />
          </div>

          {units.map((unit) => {
            const availableUnits = activeUnits.filter(
              (au) =>
                au.id === unit.unit_id || !usedUnitIds.includes(au.id),
            )

            return (
              <div
                key={unit.tempId}
                className="rounded-lg border border-border bg-muted/20 p-3 space-y-3"
              >
                {/* Main grid row */}
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_120px_72px_72px_72px_160px_160px_40px] gap-3 items-center">
                  {/* Satuan Select */}
                  <div className="space-y-1">
                    <Label className="text-xs xl:hidden">Satuan</Label>
                    <Select
                      value={unit.unit_id || undefined}
                      onValueChange={(val) => {
                        const found = activeUnits.find((u) => u.id === val)
                        updateUnit(unit.tempId, {
                          unit_id: val,
                          unit_name: found?.name ?? '',
                        })
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Pilih satuan..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableUnits.map((au) => (
                          <SelectItem key={au.id} value={au.id}>
                            {au.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Conversion Factor */}
                  <div className="space-y-1">
                    <Label className="text-xs xl:hidden">Faktor Konversi</Label>
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      className="h-8 text-xs"
                      value={unit.conversion_factor}
                      onChange={(e) =>
                        updateUnit(unit.tempId, {
                          conversion_factor: parseFloat(e.target.value) || 1,
                        })
                      }
                      placeholder="1"
                    />
                  </div>

                  {/* Is Base Unit */}
                  <div className="flex items-center gap-2 xl:justify-center">
                    <Label className="text-xs xl:hidden">Satuan Dasar</Label>
                    <Checkbox
                      checked={unit.is_base_unit}
                      onCheckedChange={(checked) => {
                        if (checked) setBaseUnit(unit.tempId)
                      }}
                    />
                  </div>

                  {/* Is Selling Unit */}
                  <div className="flex items-center gap-2 xl:justify-center">
                    <Label className="text-xs xl:hidden">Bisa Dijual</Label>
                    <Checkbox
                      checked={unit.is_selling_unit}
                      onCheckedChange={(checked) =>
                        updateUnit(unit.tempId, { is_selling_unit: !!checked })
                      }
                    />
                  </div>

                  {/* Is Purchase Unit */}
                  <div className="flex items-center gap-2 xl:justify-center">
                    <Label className="text-xs xl:hidden">Bisa Dibeli</Label>
                    <Checkbox
                      checked={unit.is_purchase_unit}
                      onCheckedChange={(checked) =>
                        updateUnit(unit.tempId, {
                          is_purchase_unit: !!checked,
                        })
                      }
                    />
                  </div>

                  {/* Purchase Price */}
                  <div className="space-y-1">
                    <Label className="text-xs xl:hidden">Harga Beli</Label>
                    <CurrencyInput
                      value={unit.purchase_price}
                      onChange={(val) =>
                        updateUnit(unit.tempId, { purchase_price: val })
                      }
                      className="h-8 text-xs"
                    />
                  </div>

                  {/* Selling Price */}
                  <div className="space-y-1">
                    <Label className="text-xs xl:hidden">Harga Jual</Label>
                    <CurrencyInput
                      value={unit.selling_price}
                      onChange={(val) =>
                        updateUnit(unit.tempId, { selling_price: val })
                      }
                      className="h-8 text-xs"
                    />
                  </div>

                  {/* Delete */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => removeUnit(unit.tempId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Conversion hint */}
                {unit.conversion_factor > 1 && unit.unit_name && (
                  <p className="text-xs text-muted-foreground ml-1">
                    Hint: 1 {unit.unit_name} = {unit.conversion_factor} satuan
                    dasar
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Warning if no base unit */}
      {units.length > 0 && !units.some((u) => u.is_base_unit) && (
        <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs text-yellow-700">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>Tandai satu satuan sebagai Satuan Dasar.</span>
        </div>
      )}
    </div>
  )
}

// ─── SupplierAssignSection ────────────────────────────────────────────────────

interface SupplierAssignSectionProps {
  suppliers: ProductSupplierRow[]
  setSuppliers: React.Dispatch<React.SetStateAction<ProductSupplierRow[]>>
  activeSuppliers: Supplier[]
}

function SupplierAssignSection({
  suppliers,
  setSuppliers,
  activeSuppliers,
}: SupplierAssignSectionProps) {
  const addSupplier = () => {
    const newRow: ProductSupplierRow = {
      supplier_id: '',
      supplier_name: '',
      is_primary: suppliers.length === 0,
      purchase_price: 0,
      supplier_product_code: '',
    }
    setSuppliers((prev) => [...prev, newRow])
  }

  const removeSupplier = (idx: number) => {
    setSuppliers((prev) => prev.filter((_, i) => i !== idx))
  }

  const updateSupplier = (
    idx: number,
    updates: Partial<ProductSupplierRow>,
  ) => {
    setSuppliers((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...updates } : s)),
    )
  }

  const setPrimarySupplier = (idx: number) => {
    setSuppliers((prev) =>
      prev.map((s, i) => ({ ...s, is_primary: i === idx })),
    )
  }

  const usedSupplierIds = suppliers
    .map((s) => s.supplier_id)
    .filter(Boolean)

  return (
    <div className="space-y-4 py-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Supplier Produk</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Assign supplier yang memasok produk ini
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSupplier}
        >
          <Plus className="h-3.5 w-3.5 mr-1.5" />
          Tambah Supplier
        </Button>
      </div>

      {suppliers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Belum ada supplier"
          description="Belum ada supplier yang ditetapkan untuk produk ini."
        />
      ) : (
        <div className="space-y-3">
          {/* Desktop column headers */}
          <div className="hidden lg:grid lg:grid-cols-[1fr_180px_180px_72px_40px] gap-2 px-3 text-xs font-medium text-muted-foreground">
            <span>Supplier</span>
            <span>Harga Beli</span>
            <span>Kode di Supplier</span>
            <span className="text-center">Utama</span>
            <span />
          </div>

          {suppliers.map((supplier, idx) => {
            const availableSuppliers = activeSuppliers.filter(
              (as_) =>
                as_.id === supplier.supplier_id ||
                !usedSupplierIds.includes(as_.id),
            )

            return (
              <div
                key={idx}
                className="rounded-lg border border-border bg-muted/20 p-3 space-y-3"
              >
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_180px_180px_72px_40px] gap-3 items-center">
                  {/* Supplier Select */}
                  <div className="space-y-1">
                    <Label className="text-xs lg:hidden">Supplier</Label>
                    <Select
                      value={supplier.supplier_id || undefined}
                      onValueChange={(val) => {
                        const found = activeSuppliers.find(
                          (s) => s.id === val,
                        )
                        updateSupplier(idx, {
                          supplier_id: val,
                          supplier_name: found?.name ?? '',
                        })
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Pilih supplier..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSuppliers.map((as_) => (
                          <SelectItem key={as_.id} value={as_.id}>
                            {as_.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Harga Beli */}
                  <div className="space-y-1">
                    <Label className="text-xs lg:hidden">
                      Harga Beli dari Supplier
                    </Label>
                    <CurrencyInput
                      value={supplier.purchase_price}
                      onChange={(val) =>
                        updateSupplier(idx, { purchase_price: val })
                      }
                      className="h-8 text-xs"
                    />
                  </div>

                  {/* Kode Produk di Supplier */}
                  <div className="space-y-1">
                    <Label className="text-xs lg:hidden">
                      Kode di Supplier
                    </Label>
                    <Input
                      className="h-8 text-xs"
                      value={supplier.supplier_product_code}
                      onChange={(e) =>
                        updateSupplier(idx, {
                          supplier_product_code: e.target.value,
                        })
                      }
                      placeholder="Opsional..."
                    />
                  </div>

                  {/* Primary */}
                  <div className="flex items-center gap-2 lg:justify-center">
                    <Label className="text-xs lg:hidden">Supplier Utama</Label>
                    <Checkbox
                      checked={supplier.is_primary}
                      onCheckedChange={(checked) => {
                        if (checked) setPrimarySupplier(idx)
                        else updateSupplier(idx, { is_primary: false })
                      }}
                    />
                  </div>

                  {/* Delete */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => removeSupplier(idx)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Primary badge */}
                {supplier.is_primary && supplier.supplier_name && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    ★ Supplier Utama
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── ProductForm ──────────────────────────────────────────────────────────────

export function ProductForm({
  productId,
  onSuccess,
  onCancel,
}: ProductFormProps) {
  // ── Hooks ──────────────────────────────────────────────────────────────────
  const { activeCategories } = useCategories()
  const { activeUnits } = useUnits()
  const { activeSuppliers } = useSuppliers()
  const { getProduct, createProduct, updateProduct, isLoading } = useProducts()

  // ── Form ───────────────────────────────────────────────────────────────────
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      code: '',
      name: '',
      description: '',
      category_id: '',
      barcode: '',
      is_active: true,
      base_unit_id: '',
      purchase_price: 0,
      selling_price: 0,
      current_stock: 0,
      min_stock: 0,
      notes: '',
    } as ProductFormValues,
  })

  const { formState } = form

  // ── Local state ────────────────────────────────────────────────────────────
  const [units, setUnits] = useState<ProductUnitRow[]>([])
  const [suppliers, setSuppliers] = useState<ProductSupplierRow[]>([])
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState('info')
  const [loadingProduct, setLoadingProduct] = useState(false)

  // ── Generate code ──────────────────────────────────────────────────────────
  const generateCode = () => {
    const timestamp = Date.now().toString(36).toUpperCase().slice(-5)
    form.setValue('code', `PRD-${timestamp}`, { shouldValidate: true })
  }

  // ── Load existing product (edit mode) ──────────────────────────────────────
  const loadProduct = useCallback(async () => {
    if (!productId) return
    setLoadingProduct(true)

    try {
      const supabase = createClient()

      const product = await getProduct(productId)
      if (!product) {
        toast.error('Produk tidak ditemukan')
        return
      }

      // Populate main form fields
      form.reset({
        code: product.code,
        name: product.name,
        description: product.description ?? '',
        category_id: product.category_id ?? '',
        barcode: product.barcode ?? '',
        is_active: product.is_active ?? true,
        base_unit_id: product.base_unit_id ?? '',
        purchase_price: product.purchase_price ?? 0,
        selling_price: product.selling_price ?? 0,
        current_stock: product.current_stock ?? 0,
        min_stock: product.min_stock ?? 0,
        notes: product.notes ?? '',
      })

      setImageUrls(product.image_urls ?? [])

      // Fetch product_units with full join
      const { data: puData } = await supabase
        .from('product_units')
        .select(
          `
          id,
          unit_id,
          conversion_factor,
          is_base_unit,
          is_selling_unit,
          is_purchase_unit,
          purchase_price,
          selling_price,
          units ( name, symbol )
        `,
        )
        .eq('product_id', productId)
        .order('is_base_unit', { ascending: false })

      if (puData) {
        const typed = puData as unknown as RawProductUnit[]
        setUnits(
          typed.map((pu) => ({
            tempId: nanoid(),
            id: pu.id,
            unit_id: pu.unit_id,
            unit_name: pu.units?.name ?? '',
            conversion_factor: pu.conversion_factor,
            is_base_unit: pu.is_base_unit ?? false,
            is_selling_unit: pu.is_selling_unit ?? false,
            is_purchase_unit: pu.is_purchase_unit ?? false,
            purchase_price: pu.purchase_price ?? 0,
            selling_price: pu.selling_price ?? 0,
          })),
        )
      }

      // Fetch product_suppliers with full join (includes supplier_product_code)
      const { data: psData } = await supabase
        .from('product_suppliers')
        .select(
          `
          id,
          supplier_id,
          is_primary,
          purchase_price,
          supplier_product_code,
          suppliers ( name )
        `,
        )
        .eq('product_id', productId)

      if (psData) {
        const typed = psData as unknown as RawProductSupplier[]
        setSuppliers(
          typed.map((ps) => ({
            supplier_id: ps.supplier_id,
            supplier_name: ps.suppliers?.name ?? '',
            is_primary: ps.is_primary ?? false,
            purchase_price: ps.purchase_price ?? 0,
            supplier_product_code: ps.supplier_product_code ?? '',
          })),
        )
      }
    } catch (err) {
      console.error('[ProductForm] loadProduct:', err)
      toast.error('Gagal memuat data produk')
    } finally {
      setLoadingProduct(false)
    }
  }, [productId, getProduct, form])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  // ── Submit ─────────────────────────────────────────────────────────────────
  const onSubmit = async (formData: ProductFormValues) => {
    const supabase = createClient()

    // Clean up optional fields (empty string → undefined/null)
    const payload = {
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      description: formData.description?.trim() || undefined,
      category_id: formData.category_id || undefined,
      barcode: formData.barcode?.trim() || undefined,
      is_active: formData.is_active,
      base_unit_id: formData.base_unit_id || undefined,
      purchase_price: formData.purchase_price,
      selling_price: formData.selling_price,
      current_stock: productId ? undefined : formData.current_stock, // readonly on edit
      min_stock: formData.min_stock,
      notes: formData.notes?.trim() || undefined,
      image_urls: imageUrls.length > 0 ? imageUrls : undefined,
    }

    // 1. Save product row
    let savedProductId: string

    if (productId) {
      const { current_stock: _omit, ...updatePayload } = payload
      void _omit
      const ok = await updateProduct(productId, updatePayload)
      if (!ok) {
        toast.error('Gagal mengupdate produk')
        return
      }
      savedProductId = productId
    } else {
      const result = await createProduct(payload)
      if (!result) {
        toast.error('Gagal membuat produk')
        return
      }
      savedProductId = result.id
    }

    // 2. Manage product_units (delete all → re-insert)
    if (productId) {
      const { error: delUnitErr } = await supabase
        .from('product_units')
        .delete()
        .eq('product_id', productId)

      if (delUnitErr) {
        console.error('[ProductForm] delete product_units:', delUnitErr)
        toast.error('Gagal menghapus satuan lama')
        return
      }
    }

    if (units.length > 0) {
      const { error: insertUnitErr } = await supabase
        .from('product_units')
        .insert(
          units
            .filter((u) => u.unit_id) // skip rows without unit selection
            .map((u) => ({
              product_id: savedProductId,
              unit_id: u.unit_id,
              conversion_factor: u.conversion_factor,
              is_base_unit: u.is_base_unit,
              is_selling_unit: u.is_selling_unit,
              is_purchase_unit: u.is_purchase_unit,
              purchase_price: u.purchase_price || null,
              selling_price: u.selling_price || null,
            })),
        )

      if (insertUnitErr) {
        console.error('[ProductForm] insert product_units:', insertUnitErr)
        toast.error('Produk disimpan, tapi gagal menyimpan satuan')
      }
    }

    // 3. Manage product_suppliers (delete all → re-insert)
    if (productId) {
      const { error: delSupErr } = await supabase
        .from('product_suppliers')
        .delete()
        .eq('product_id', productId)

      if (delSupErr) {
        console.error('[ProductForm] delete product_suppliers:', delSupErr)
        toast.error('Gagal menghapus supplier lama')
        return
      }
    }

    if (suppliers.length > 0) {
      const { error: insertSupErr } = await supabase
        .from('product_suppliers')
        .insert(
          suppliers
            .filter((s) => s.supplier_id) // skip rows without supplier selection
            .map((s) => ({
              product_id: savedProductId,
              supplier_id: s.supplier_id,
              is_primary: s.is_primary,
              purchase_price: s.purchase_price || null,
              supplier_product_code: s.supplier_product_code || null,
            })),
        )

      if (insertSupErr) {
        console.error('[ProductForm] insert product_suppliers:', insertSupErr)
        toast.error('Produk disimpan, tapi gagal menyimpan supplier')
      }
    }

    // 4. Success
    toast.success(
      productId ? 'Produk berhasil diupdate' : 'Produk berhasil ditambahkan',
    )
    onSuccess?.(savedProductId)
  }

  // ── Tab error indicators ───────────────────────────────────────────────────
  const hasInfoTabError = !!(
    formState.errors.code ||
    formState.errors.name ||
    formState.errors.barcode
  )
  const hasPriceTabError = !!(
    formState.errors.purchase_price ||
    formState.errors.selling_price ||
    formState.errors.current_stock ||
    formState.errors.min_stock
  )

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loadingProduct) {
    return <FormSkeleton />
  }

  // ── Current code for image folder ──────────────────────────────────────────
  const watchedCode = form.watch('code')
  const imageFolder = productId || watchedCode || 'temp'

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="info" className="relative gap-1.5">
              Info Dasar
              {hasInfoTabError && (
                <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              )}
            </TabsTrigger>
            <TabsTrigger value="harga" className="relative gap-1.5">
              Harga &amp; Stok
              {hasPriceTabError && (
                <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              )}
            </TabsTrigger>
            <TabsTrigger value="satuan">
              Satuan
              {units.length > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold text-primary">
                  {units.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="supplier">
              Supplier
              {suppliers.length > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] font-semibold text-primary">
                  {suppliers.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Tab 1: Info Dasar ────────────────────────────────────────── */}
          <TabsContent value="info" className="mt-6 space-y-5">
            {/* Kode Produk */}
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Kode Produk{' '}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="PRD-XXXXX"
                        className="uppercase"
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                        maxLength={20}
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateCode}
                      className="shrink-0"
                    >
                      <Wand2 className="h-3.5 w-3.5 mr-1.5" />
                      Auto
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Nama Produk */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Nama Produk <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Nama produk lengkap"
                      maxLength={200}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Kategori + Barcode (2 col) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <FormField
                control={form.control}
                name="category_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kategori</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || undefined}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kategori..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activeCategories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="barcode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Barcode</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Scan atau ketik barcode..."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Deskripsi */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deskripsi</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Deskripsi produk (opsional)..."
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Upload Gambar */}
            <div className="space-y-1.5">
              <Label>Gambar Produk</Label>
              <ImageUpload
                value={imageUrls}
                onChange={setImageUrls}
                bucket="product-images"
                folder={imageFolder}
                maxFiles={5}
              />
            </div>

            {/* Status Aktif */}
            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-4">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div>
                      <FormLabel className="cursor-pointer text-sm font-medium leading-none">
                        Produk Aktif
                      </FormLabel>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Produk aktif dapat dijual dan muncul di katalog
                      </p>
                    </div>
                  </div>
                </FormItem>
              )}
            />
          </TabsContent>

          {/* ── Tab 2: Harga & Stok ──────────────────────────────────────── */}
          <TabsContent value="harga" className="mt-6 space-y-5">
            {/* Harga Beli + Harga Jual */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <FormField
                control={form.control}
                name="purchase_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Harga Beli (HPP)</FormLabel>
                    <FormControl>
                      <CurrencyInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="0"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="selling_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Harga Jual <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <CurrencyInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="0"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Stok Awal + Stok Minimum */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <FormField
                control={form.control}
                name="current_stock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stok Awal</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value))
                        }
                        disabled={!!productId}
                        readOnly={!!productId}
                        className={cn(
                          productId &&
                            'cursor-not-allowed bg-muted text-muted-foreground',
                        )}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="min_stock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stok Minimum</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value))
                        }
                        placeholder="0"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Satuan Dasar */}
            <FormField
              control={form.control}
              name="base_unit_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Satuan Dasar</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || undefined}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih satuan dasar..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {activeUnits.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.name}
                          {unit.symbol ? ` (${unit.symbol})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Info box for edit mode */}
            {productId && (
              <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <p>
                  Untuk mengubah stok, gunakan fitur{' '}
                  <strong>Stok Opname</strong> atau{' '}
                  <strong>Pembelian (GRN)</strong>. Perubahan stok langsung
                  tidak diperbolehkan agar riwayat stok tetap akurat.
                </p>
              </div>
            )}

            {/* Catatan */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Catatan</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Catatan tambahan produk (opsional)..."
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>

          {/* ── Tab 3: Satuan ────────────────────────────────────────────── */}
          <TabsContent value="satuan" className="mt-6">
            <UnitManagerSection
              units={units}
              setUnits={setUnits}
              activeUnits={activeUnits}
            />
          </TabsContent>

          {/* ── Tab 4: Supplier ──────────────────────────────────────────── */}
          <TabsContent value="supplier" className="mt-6">
            <SupplierAssignSection
              suppliers={suppliers}
              setSuppliers={setSuppliers}
              activeSuppliers={activeSuppliers}
            />
          </TabsContent>
        </Tabs>

        {/* ── Footer Actions ────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            Batal
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            )}
            {productId ? 'Simpan Perubahan' : 'Tambah Produk'}
          </Button>
        </div>
      </form>
    </Form>
  )
}
