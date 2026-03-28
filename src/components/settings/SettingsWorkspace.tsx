'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  FileDigit,
  Package2,
  Printer,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Store,
  CalendarRange,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader } from '@/components/shared'
import { useSettings } from '@/hooks/useSettings'
import { formatDateShort } from '@/lib/utils/date'
import { cn } from '@/lib/utils'

type SectionKey = 'store' | 'documents' | 'inventory' | 'tax' | 'display' | 'printer'

function Field({
  label,
  children,
  description,
}: {
  label: string
  children: React.ReactNode
  description?: string
}) {
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label className="text-sm font-medium">{label}</Label>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-muted/20 p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function SectionCard({
  title,
  description,
  icon: Icon,
  actionLabel,
  onAction,
  saving,
  children,
}: {
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  actionLabel: string
  onAction: () => Promise<void>
  saving: boolean
  children: React.ReactNode
}) {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="border-b border-border/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-2 text-primary">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="mt-1">{description}</CardDescription>
            </div>
          </div>
          <Button onClick={onAction} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Menyimpan...' : actionLabel}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">{children}</CardContent>
    </Card>
  )
}

export function SettingsWorkspace() {
  const { settings, isLoading, error, updateSettings } = useSettings()
  const [hasHydrated, setHasHydrated] = useState(false)
  const [savingSection, setSavingSection] = useState<SectionKey | null>(null)

  const [storeInfo, setStoreInfo] = useState({
    name: 'Toko Tani Makmur',
    address: '',
    phone: '',
    email: '',
    logoUrl: '',
    taxNumber: '',
  })
  const [documents, setDocuments] = useState({
    invoicePrefix: 'INV',
    poPrefix: 'PO',
    grnPrefix: 'GRN',
    invoiceSequenceLength: '6',
  })
  const [inventory, setInventory] = useState({
    defaultStockMethod: 'FEFO' as 'FIFO' | 'FEFO',
    lowStockAlertDays: '0',
    expiryAlertDays: '30',
  })
  const [tax, setTax] = useState({
    enabled: false,
    label: 'PPN',
    rate: '11',
  })
  const [display, setDisplay] = useState({
    timezone: 'Asia/Jakarta',
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'IDR',
  })
  const [printer, setPrinter] = useState({
    printAuto: false,
    showCashier: true,
    showLogo: true,
    footerText: 'Terima kasih telah berbelanja!',
    printerName: 'Thermal Printer',
    paperWidth: '58',
  })

  useEffect(() => {
    if (isLoading || hasHydrated) return

    queueMicrotask(() => {
      setStoreInfo({
        name: settings.store_name || 'Toko Tani Makmur',
        address: settings.store_address || '',
        phone: settings.store_phone || '',
        email: settings.store_email || '',
        logoUrl: settings.store_logo_url || '',
        taxNumber: settings.store_tax_number || '',
      })
      setDocuments({
        invoicePrefix: settings.invoice_prefix || 'INV',
        poPrefix: settings.po_prefix || 'PO',
        grnPrefix: settings.grn_prefix || 'GRN',
        invoiceSequenceLength: settings.invoice_sequence_length || '6',
      })
      setInventory({
        defaultStockMethod:
          (settings.default_stock_method || 'FEFO').toUpperCase() === 'FIFO'
            ? 'FIFO'
            : 'FEFO',
        lowStockAlertDays: settings.low_stock_alert_days || '0',
        expiryAlertDays: settings.expiry_alert_days || '30',
      })
      setTax({
        enabled: (settings.tax_enabled || 'false').toLowerCase() === 'true',
        label: settings.tax_label || 'PPN',
        rate: settings.tax_rate || '11',
      })
      setDisplay({
        timezone: settings.timezone || 'Asia/Jakarta',
        dateFormat: settings.date_format || 'dd/MM/yyyy',
        numberFormat: settings.number_format || 'IDR',
      })
      setPrinter({
        printAuto: (settings.receipt_print_auto || 'false').toLowerCase() === 'true',
        showCashier: (settings.receipt_show_cashier || 'true').toLowerCase() !== 'false',
        showLogo: (settings.receipt_show_logo || 'true').toLowerCase() !== 'false',
        footerText: settings.receipt_footer_text || 'Terima kasih telah berbelanja!',
        printerName: settings.printer_name || 'Thermal Printer',
        paperWidth: settings.printer_paper_width || '58',
      })

      setHasHydrated(true)
    })
  }, [hasHydrated, isLoading, settings])

  const save = async (section: SectionKey, updates: Record<string, string>, success: string) => {
    setSavingSection(section)
    const ok = await updateSettings(updates)
    setSavingSection(null)

    if (ok) {
      toast.success(success)
    } else {
      toast.error(error ?? 'Gagal menyimpan pengaturan')
    }
  }

  const todayStamp = useMemo(() => new Date().toISOString().slice(0, 10).replace(/-/g, ''), [])
  const invoiceSample = `${documents.invoicePrefix}-${todayStamp}-0001`
  const poSample = `${documents.poPrefix}-${todayStamp}-0001`
  const grnSample = `${documents.grnPrefix}-${todayStamp}-0001`

  if (isLoading && !hasHydrated) {
    return (
      <div className="space-y-6">
        <PageHeader title="Pengaturan Aplikasi" description="Memuat konfigurasi..." />
        <div className="h-[540px] rounded-2xl border border-border/70 bg-muted/30" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Aplikasi"
        description="Kelola informasi toko, nomor dokumen, stok, pajak, tampilan, dan printer."
        actions={
          <Badge variant="outline" className="rounded-full px-3 py-1">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Sprint 6
          </Badge>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.9fr)]">
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70">
            <CardTitle>Konfigurasi</CardTitle>
            <CardDescription>
              Simpan tiap tab secara independen agar perubahan tetap aman dan cepat.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs defaultValue="store" className="space-y-6">
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0">
                <TabsTrigger value="store" className="rounded-full px-4 py-2">
                  <Store className="mr-2 h-4 w-4" />
                  Info Toko
                </TabsTrigger>
                <TabsTrigger value="documents" className="rounded-full px-4 py-2">
                  <FileDigit className="mr-2 h-4 w-4" />
                  Nomor Dokumen
                </TabsTrigger>
                <TabsTrigger value="inventory" className="rounded-full px-4 py-2">
                  <Package2 className="mr-2 h-4 w-4" />
                  Stok & Inventori
                </TabsTrigger>
                <TabsTrigger value="tax" className="rounded-full px-4 py-2">
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Pajak
                </TabsTrigger>
                <TabsTrigger value="display" className="rounded-full px-4 py-2">
                  <CalendarRange className="mr-2 h-4 w-4" />
                  Tampilan
                </TabsTrigger>
                <TabsTrigger value="printer" className="rounded-full px-4 py-2">
                  <Printer className="mr-2 h-4 w-4" />
                  Printer
                </TabsTrigger>
              </TabsList>

              <TabsContent value="store" className="mt-0">
                <SectionCard
                  title="Informasi Toko"
                  description="Dipakai di invoice, PO, GRN, dan pratinjau dokumen."
                  icon={Store}
                  actionLabel="Simpan Informasi"
                  saving={savingSection === 'store'}
                  onAction={() =>
                    save(
                      'store',
                      {
                        store_name: storeInfo.name.trim() || 'Toko Tani Makmur',
                        store_address: storeInfo.address.trim(),
                        store_phone: storeInfo.phone.trim(),
                        store_email: storeInfo.email.trim(),
                        store_logo_url: storeInfo.logoUrl.trim(),
                        store_tax_number: storeInfo.taxNumber.trim(),
                      },
                      'Informasi toko tersimpan.',
                    )
                  }
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Nama toko">
                      <Input value={storeInfo.name} onChange={(event) => setStoreInfo((c) => ({ ...c, name: event.target.value }))} />
                    </Field>
                    <Field label="Nomor pajak">
                      <Input value={storeInfo.taxNumber} onChange={(event) => setStoreInfo((c) => ({ ...c, taxNumber: event.target.value }))} />
                    </Field>
                    <Field label="Telepon">
                      <Input value={storeInfo.phone} onChange={(event) => setStoreInfo((c) => ({ ...c, phone: event.target.value }))} />
                    </Field>
                    <Field label="Email">
                      <Input value={storeInfo.email} onChange={(event) => setStoreInfo((c) => ({ ...c, email: event.target.value }))} />
                    </Field>
                  </div>
                  <Field label="Alamat">
                    <Textarea value={storeInfo.address} onChange={(event) => setStoreInfo((c) => ({ ...c, address: event.target.value }))} />
                  </Field>
                  <Field label="Logo URL">
                    <Input value={storeInfo.logoUrl} onChange={(event) => setStoreInfo((c) => ({ ...c, logoUrl: event.target.value }))} />
                  </Field>
                </SectionCard>
              </TabsContent>

              <TabsContent value="documents" className="mt-0">
                <SectionCard
                  title="Nomor Dokumen"
                  description="Prefix dan panjang urutan untuk invoice, PO, dan GRN."
                  icon={FileDigit}
                  actionLabel="Simpan Nomor"
                  saving={savingSection === 'documents'}
                  onAction={() =>
                    save(
                      'documents',
                      {
                        invoice_prefix: documents.invoicePrefix.trim().toUpperCase() || 'INV',
                        po_prefix: documents.poPrefix.trim().toUpperCase() || 'PO',
                        grn_prefix: documents.grnPrefix.trim().toUpperCase() || 'GRN',
                        invoice_sequence_length: String(
                          Math.max(3, Number.parseInt(documents.invoiceSequenceLength, 10) || 6),
                        ),
                      },
                      'Format nomor dokumen tersimpan.',
                    )
                  }
                >
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <Field label="Prefix invoice">
                      <Input value={documents.invoicePrefix} onChange={(event) => setDocuments((c) => ({ ...c, invoicePrefix: event.target.value.toUpperCase() }))} />
                    </Field>
                    <Field label="Prefix PO">
                      <Input value={documents.poPrefix} onChange={(event) => setDocuments((c) => ({ ...c, poPrefix: event.target.value.toUpperCase() }))} />
                    </Field>
                    <Field label="Prefix GRN">
                      <Input value={documents.grnPrefix} onChange={(event) => setDocuments((c) => ({ ...c, grnPrefix: event.target.value.toUpperCase() }))} />
                    </Field>
                    <Field label="Panjang urutan">
                      <Input
                        type="number"
                        min={3}
                        value={documents.invoiceSequenceLength}
                        onChange={(event) => setDocuments((c) => ({ ...c, invoiceSequenceLength: event.target.value }))}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Invoice</p>
                      <p className="mt-2 font-mono text-sm">{invoiceSample}</p>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">PO</p>
                      <p className="mt-2 font-mono text-sm">{poSample}</p>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">GRN</p>
                      <p className="mt-2 font-mono text-sm">{grnSample}</p>
                    </div>
                  </div>
                </SectionCard>
              </TabsContent>

              <TabsContent value="inventory" className="mt-0">
                <SectionCard
                  title="Stok & Inventori"
                  description="Atur metode stok default dan threshold alert stok/expired."
                  icon={Package2}
                  actionLabel="Simpan Inventori"
                  saving={savingSection === 'inventory'}
                  onAction={() =>
                    save(
                      'inventory',
                      {
                        default_stock_method: inventory.defaultStockMethod,
                        low_stock_alert_days: String(Math.max(0, Number.parseInt(inventory.lowStockAlertDays, 10) || 0)),
                        expiry_alert_days: String(Math.max(0, Number.parseInt(inventory.expiryAlertDays, 10) || 30)),
                      },
                      'Pengaturan stok tersimpan.',
                    )
                  }
                >
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Metode stok default">
                      <div className="grid grid-cols-2 gap-2">
                        {(['FIFO', 'FEFO'] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setInventory((c) => ({ ...c, defaultStockMethod: method }))}
                            className={cn(
                              'rounded-2xl border px-4 py-3 text-left text-sm transition-colors',
                              inventory.defaultStockMethod === method
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border/70 bg-background hover:bg-muted/40',
                            )}
                          >
                            <span className="font-medium">{method}</span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {method === 'FIFO' ? 'First In, First Out' : 'First Expired, First Out'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </Field>
                    <Field label="Alert stok rendah">
                      <Input type="number" min={0} value={inventory.lowStockAlertDays} onChange={(event) => setInventory((c) => ({ ...c, lowStockAlertDays: event.target.value }))} />
                    </Field>
                    <Field label="Alert expired">
                      <Input type="number" min={0} value={inventory.expiryAlertDays} onChange={(event) => setInventory((c) => ({ ...c, expiryAlertDays: event.target.value }))} />
                    </Field>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Threshold notifikasi stok" description="Dipakai di dashboard dan laporan stok rendah.">
                      <Input type="number" min={0} value={inventory.lowStockAlertDays} onChange={(event) => setInventory((c) => ({ ...c, lowStockAlertDays: event.target.value }))} />
                    </Field>
                    <Field label="Threshold notifikasi expired" description="Dipakai di dashboard dan laporan kadaluarsa.">
                      <Input type="number" min={0} value={inventory.expiryAlertDays} onChange={(event) => setInventory((c) => ({ ...c, expiryAlertDays: event.target.value }))} />
                    </Field>
                  </div>
                </SectionCard>
              </TabsContent>

              <TabsContent value="tax" className="mt-0">
                <SectionCard
                  title="Pajak"
                  description="Aktifkan PPN dan tentukan label serta rate yang dipakai."
                  icon={ShieldCheck}
                  actionLabel="Simpan Pajak"
                  saving={savingSection === 'tax'}
                  onAction={() =>
                    save(
                      'tax',
                      {
                        tax_enabled: String(tax.enabled),
                        tax_rate: String(Math.max(0, Number.parseFloat(tax.rate) || 0)),
                        tax_label: tax.label.trim() || 'PPN',
                      },
                      'Pengaturan pajak tersimpan.',
                    )
                  }
                >
                  <ToggleRow
                    label="Aktifkan PPN"
                    description="Jika aktif, pajak dihitung di transaksi dan laporan."
                    checked={tax.enabled}
                    onCheckedChange={(checked) => setTax((c) => ({ ...c, enabled: checked }))}
                  />
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Label pajak">
                      <Input value={tax.label} onChange={(event) => setTax((c) => ({ ...c, label: event.target.value }))} />
                    </Field>
                    <Field label="Persentase pajak">
                      <Input type="number" step="0.01" min={0} value={tax.rate} onChange={(event) => setTax((c) => ({ ...c, rate: event.target.value }))} />
                    </Field>
                  </div>
                </SectionCard>
              </TabsContent>

              <TabsContent value="display" className="mt-0">
                <SectionCard
                  title="Tampilan"
                  description="Konfigurasi regional untuk tanggal dan angka."
                  icon={CalendarRange}
                  actionLabel="Simpan Tampilan"
                  saving={savingSection === 'display'}
                  onAction={() =>
                    save(
                      'display',
                      {
                        timezone: display.timezone.trim() || 'Asia/Jakarta',
                        date_format: display.dateFormat.trim() || 'dd/MM/yyyy',
                        number_format: display.numberFormat.trim() || 'IDR',
                      },
                      'Pengaturan tampilan tersimpan.',
                    )
                  }
                >
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Timezone">
                      <Input value={display.timezone} onChange={(event) => setDisplay((c) => ({ ...c, timezone: event.target.value }))} />
                    </Field>
                    <Field label="Format tanggal">
                      <Input value={display.dateFormat} onChange={(event) => setDisplay((c) => ({ ...c, dateFormat: event.target.value }))} />
                    </Field>
                    <Field label="Format angka">
                      <Input value={display.numberFormat} onChange={(event) => setDisplay((c) => ({ ...c, numberFormat: event.target.value }))} />
                    </Field>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 text-sm text-muted-foreground">
                    Contoh tanggal: <span className="font-medium text-foreground">{formatDateShort(new Date())}</span>
                  </div>
                </SectionCard>
              </TabsContent>

              <TabsContent value="printer" className="mt-0">
                <SectionCard
                  title="Printer"
                  description="Atur perilaku cetak struk dan elemen yang tampil di struk."
                  icon={Printer}
                  actionLabel="Simpan Printer"
                  saving={savingSection === 'printer'}
                  onAction={() =>
                    save(
                      'printer',
                      {
                        receipt_print_auto: String(printer.printAuto),
                        receipt_show_cashier: String(printer.showCashier),
                        receipt_show_logo: String(printer.showLogo),
                        receipt_footer_text: printer.footerText.trim(),
                        printer_name: printer.printerName.trim(),
                        printer_paper_width: printer.paperWidth.trim(),
                      },
                      'Pengaturan printer tersimpan.',
                    )
                  }
                >
                  <div className="space-y-3">
                    <ToggleRow
                      label="Cetak otomatis"
                      description="Struk akan dipicu otomatis setelah transaksi selesai."
                      checked={printer.printAuto}
                      onCheckedChange={(checked) => setPrinter((c) => ({ ...c, printAuto: checked }))}
                    />
                    <ToggleRow
                      label="Tampilkan kasir"
                      description="Nama kasir tampil di struk dan PDF."
                      checked={printer.showCashier}
                      onCheckedChange={(checked) => setPrinter((c) => ({ ...c, showCashier: checked }))}
                    />
                    <ToggleRow
                      label="Tampilkan logo"
                      description="Logo toko muncul jika tersedia."
                      checked={printer.showLogo}
                      onCheckedChange={(checked) => setPrinter((c) => ({ ...c, showLogo: checked }))}
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Nama printer">
                      <Input value={printer.printerName} onChange={(event) => setPrinter((c) => ({ ...c, printerName: event.target.value }))} />
                    </Field>
                    <Field label="Lebar kertas">
                      <Input value={printer.paperWidth} onChange={(event) => setPrinter((c) => ({ ...c, paperWidth: event.target.value }))} />
                    </Field>
                    <Field label="Footer struk">
                      <Input value={printer.footerText} onChange={(event) => setPrinter((c) => ({ ...c, footerText: event.target.value }))} />
                    </Field>
                  </div>
                </SectionCard>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border/70 bg-gradient-to-br from-background to-muted/30 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="h-5 w-5 text-primary" />
                Pratinjau Aktif
              </CardTitle>
              <CardDescription>Ringkasan singkat dari pengaturan yang sedang dipakai.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-border/70 bg-background p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Nama toko</p>
                <p className="mt-1 text-lg font-semibold">{storeInfo.name || 'Toko Tani Makmur'}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {storeInfo.address || 'Alamat toko belum diisi.'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-border/70 bg-background p-3">
                  <p className="text-xs uppercase text-muted-foreground">Invoice</p>
                  <p className="mt-1 font-mono text-sm">{invoiceSample}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-background p-3">
                  <p className="text-xs uppercase text-muted-foreground">PO</p>
                  <p className="mt-1 font-mono text-sm">{poSample}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-background p-3">
                  <p className="text-xs uppercase text-muted-foreground">GRN</p>
                  <p className="mt-1 font-mono text-sm">{grnSample}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-background p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Metode stok</span>
                  <Badge variant="outline">{inventory.defaultStockMethod}</Badge>
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Pajak</span>
                  <Badge variant={tax.enabled ? 'default' : 'secondary'}>
                    {tax.enabled ? `${tax.label} ${tax.rate}%` : 'Nonaktif'}
                  </Badge>
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Printer</span>
                  <Badge variant="outline">{printer.paperWidth} mm</Badge>
                </div>
              </div>

              <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-4 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Catatan</p>
                <p className="mt-1">
                  Pengaturan ini langsung dipakai oleh dokumen transaksi dan tampilan laporan setelah disimpan.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
