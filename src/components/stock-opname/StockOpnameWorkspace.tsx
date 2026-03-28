'use client'

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardCheck, Plus, Search, Save, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState, PageHeader } from '@/components/shared'
import { usePermissions } from '@/hooks/usePermissions'
import { useProducts, type ProductWithRelations } from '@/hooks/useProducts'
import { useStockOpname } from '@/hooks/useStockOpname'
import { useAuthStore } from '@/stores/authStore'
import type { StockOpnameDraftItem } from '@/types/app'
import { mapProductsToStockOpnameItems, summarizeStockOpnameItems } from '@/lib/utils/stockOpname'
import { cn } from '@/lib/utils'

function getCategoryId(product: ProductWithRelations) {
  return product.category_id ?? 'uncategorized'
}

function getCategoryName(product: ProductWithRelations) {
  return product.categories?.name ?? 'Tanpa kategori'
}

function changeItem(
  items: StockOpnameDraftItem[],
  productId: string,
  next: Partial<StockOpnameDraftItem>,
) {
  return items.map((item) =>
    item.productId === productId
      ? {
          ...item,
          ...next,
        }
      : item,
  )
}

export function StockOpnameWorkspace() {
  const router = useRouter()
  const { can } = usePermissions()
  const { profile } = useAuthStore()
  const { products, isLoading: productsLoading } = useProducts()
  const { createStockOpname, isLoading: saving } = useStockOpname()

  const [scope, setScope] = useState('all')
  const [search, setSearch] = useState('')
  const [opnameDate, setOpnameDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<StockOpnameDraftItem[]>([])
  const deferredSearch = useDeferredValue(search)
  const dateFieldId = useId()
  const categoryFieldId = useId()
  const searchFieldId = useId()
  const notesFieldId = useId()
  const actualStockRefs = useRef<(HTMLInputElement | null)[]>([])

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const product of products) {
      if (!product.categories) continue
      map.set(getCategoryId(product), product.categories.name)
    }
    return [{ id: 'all', name: 'Semua kategori' }, ...Array.from(map.entries()).map(([id, name]) => ({ id, name }))]
  }, [products])

  const visibleProducts = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase()
    return products.filter((product) => {
      if (product.is_active === false) return false
      if (scope !== 'all' && getCategoryId(product) !== scope) return false
      if (!term) return true
      return [product.code, product.name, product.description ?? '', getCategoryName(product)]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [products, scope, deferredSearch])

  useEffect(() => {
    actualStockRefs.current = actualStockRefs.current.slice(0, items.length)
  }, [items.length])

  const summary = useMemo(() => summarizeStockOpnameItems(items), [items])

  const loadProducts = () => {
    if (visibleProducts.length === 0) {
      toast.error('Tidak ada produk yang cocok dengan scope ini.')
      return
    }

    setItems(mapProductsToStockOpnameItems(visibleProducts))
    toast.success(`${visibleProducts.length} produk berhasil dimuat.`)
  }

  const focusStockInput = (index: number) => {
    const nextInput = actualStockRefs.current[index]
    if (!nextInput) return
    nextInput.focus()
    nextInput.select()
  }

  const handleSubmit = async () => {
    if (!can('stock', 'opname')) {
      toast.error('Anda tidak memiliki izin untuk stok opname.')
      return
    }

    if (!profile?.id) {
      toast.error('Profil pengguna belum siap.')
      return
    }

    if (items.length === 0) {
      toast.error('Muat minimal satu produk terlebih dahulu.')
      return
    }

    const result = await createStockOpname({
      opname_date: opnameDate,
      notes: notes || undefined,
      created_by: profile.id,
      items: items.map((item) => ({
        product_id: item.productId,
        unit_id: item.unitId || null,
        system_stock: Number(item.systemStock ?? 0),
        actual_stock: Number(item.actualStock ?? 0),
        notes: item.notes || null,
      })),
    })

    if (!result) {
      toast.error('Gagal menyimpan opname. Periksa data dan coba lagi.')
      return
    }

    toast.success(`Stok opname ${result.opname_number} berhasil disimpan.`)
    router.push(`/stock/opname/${result.id}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buat Sesi Opname"
        description="Pilih scope produk, isi stok aktual, lalu simpan untuk menerapkan penyesuaian."
        backHref="/stock/opname"
        actions={
          <Badge variant="outline" className="rounded-full px-3 py-1">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Atomic write
          </Badge>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.9fr)]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Scope Opname</CardTitle>
            <CardDescription>Pilih kategori atau cari produk sebelum memuat daftar item.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor={dateFieldId}>Tanggal opname</Label>
                <Input
                  id={dateFieldId}
                  type="date"
                  value={opnameDate}
                  onChange={(event) => setOpnameDate(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={categoryFieldId}>Kategori</Label>
                <Select value={scope} onValueChange={setScope}>
                  <SelectTrigger id={categoryFieldId}>
                    <SelectValue placeholder="Semua kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={searchFieldId}>Cari produk</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id={searchFieldId}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari kode, nama, atau kategori..."
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={loadProducts} disabled={productsLoading}>
                <Plus className="mr-2 h-4 w-4" />
                Muat Produk
              </Button>
              <Badge variant="secondary" className="rounded-full px-3 py-1" aria-live="polite">
                {visibleProducts.length} produk cocok
              </Badge>
              <Badge variant="outline" className="rounded-full px-3 py-1" aria-live="polite">
                {items.length} dimuat
              </Badge>
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="Belum ada item opname"
                description="Klik muat produk untuk membuat daftar cek stok dari scope yang dipilih."
                action={{ label: 'Muat Produk', onClick: loadProducts }}
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border">
                <Table className="min-w-[780px]">
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Produk</TableHead>
                      <TableHead>Stok Sistem</TableHead>
                      <TableHead>Stok Aktual</TableHead>
                      <TableHead className="text-right">Selisih</TableHead>
                      <TableHead>Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item, index) => {
                      const diff = Number(item.actualStock ?? 0) - Number(item.systemStock ?? 0)
                      return (
                        <TableRow key={item.productId} className={cn(diff > 0 && 'bg-emerald-50/40', diff < 0 && 'bg-red-50/40')}>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-medium">{item.productName}</p>
                              <p className="text-xs text-muted-foreground">
                                {item.productCode} • {item.unitName}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>{Number(item.systemStock).toFixed(0)}</TableCell>
                          <TableCell>
                            <Input
                              ref={(element) => {
                                actualStockRefs.current[index] = element
                              }}
                              aria-label={`Stok aktual ${item.productName}`}
                              type="number"
                              step="0.001"
                              min={0}
                              inputMode="decimal"
                              value={item.actualStock}
                              onKeyDown={(event) => {
                                if (event.key !== 'Enter' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
                                  return
                                }
                                event.preventDefault()
                                const direction = event.key === 'ArrowUp' ? -1 : 1
                                const nextIndex = Math.min(
                                  Math.max(index + direction, 0),
                                  items.length - 1,
                                )
                                focusStockInput(nextIndex)
                              }}
                              onChange={(event) =>
                                setItems((current) =>
                                  changeItem(current, item.productId, {
                                    actualStock: Number(event.target.value || 0),
                                  }),
                                )
                              }
                              className="w-32"
                            />
                          </TableCell>
                          <TableCell className={cn('text-right font-medium', diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                            {diff > 0 ? '+' : ''}
                            {diff.toFixed(0)}
                          </TableCell>
                          <TableCell>
                            <Input
                              aria-label={`Catatan ${item.productName}`}
                              value={item.notes ?? ''}
                              onChange={(event) =>
                                setItems((current) =>
                                  changeItem(current, item.productId, {
                                    notes: event.target.value,
                                  }),
                                )
                              }
                              placeholder="Catatan"
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border/70 bg-gradient-to-br from-background to-muted/30 shadow-sm">
            <CardHeader>
              <CardTitle>Ringkasan</CardTitle>
              <CardDescription>Selisih akan langsung dipakai untuk adjustment stok.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border/70 bg-background p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Produk</p>
                  <p className="mt-1 text-2xl font-semibold">{items.length}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-background p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Selisih bersih</p>
                  <p className="mt-1 text-2xl font-semibold">
                    {summary.totalDifference > 0 ? '+' : ''}
                    {summary.totalDifference.toFixed(0)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Surplus</span>
                  <span className="font-medium text-emerald-600">{summary.positiveCount}</span>
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Defisit</span>
                  <span className="font-medium text-red-600">{summary.negativeCount}</span>
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Sama</span>
                  <span className="font-medium">{summary.zeroCount}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-4">
                <Label htmlFor={notesFieldId} className="text-sm font-medium">Catatan umum</Label>
                <Textarea
                  id={notesFieldId}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Catatan umum sesi opname"
                  className="mt-2 min-h-[120px]"
                />
              </div>

              <Button className="w-full" onClick={handleSubmit} disabled={saving || items.length === 0}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Menyimpan...' : 'Simpan & Terapkan'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
