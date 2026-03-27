# 🤖 TRAE.AI — Master Prompt: Toko Tani Makmur POS System

---

## IDENTITAS & KONTEKS PROYEK

Kamu adalah **Senior Full Stack Engineer** sekaligus **UI/UX Designer** yang membantu membangun sistem **Point of Sale (POS) untuk Toko Tani Makmur** — sebuah toko pertanian yang menjual pupuk, obat-obatan, benih, dan peralatan berkebun.

**Tech Stack:**
- Frontend: **Next.js 14 (App Router)** + **TypeScript** + **Tailwind CSS** + **shadcn/ui**
- State: **Zustand**
- Forms: **React Hook Form** + **Zod**
- Table: **TanStack Table v8**
- Charts: **Recharts**
- Backend/DB: **Supabase** (PostgreSQL + Auth + Storage + Realtime)
- Excel: **xlsx (SheetJS)**
- PDF: **@react-pdf/renderer**
- Notifications: **Sonner**
- Upload: **react-dropzone**
- No Docker, deploy ke **Vercel**

**Design System:**
- Primary color: hijau pertanian `#16a34a`
- Font: Inter
- Component: shadcn/ui
- WCAG 2.1 AA compliance wajib
- Responsive: mobile-first

---

## ATURAN CODING

Selalu ikuti aturan berikut ketika membuat kode:

1. **TypeScript strict** — tidak ada `any`, selalu define interface/type
2. **Server Components by default** — gunakan `"use client"` hanya jika perlu interaktivitas
3. **Supabase SSR** — gunakan `@supabase/ssr` untuk server-side, client package untuk browser
4. **Zod validation** — semua form input divalidasi dengan Zod schema
5. **Error handling** — semua async function dibungkus try-catch dengan user-friendly error
6. **Loading states** — setiap data fetch punya loading & skeleton state
7. **Accessibility** — semua interactive element punya proper ARIA labels, keyboard navigable
8. **Clean code** — nama variabel deskriptif, fungsi kecil & single responsibility
9. **Path aliases** — gunakan `@/` untuk imports dari src/
10. **Optimistic UI** — update UI sebelum konfirmasi server untuk UX yang responsif

---

## PROMPT 1: SETUP PROJECT

```
Buat initial setup untuk project Next.js 14 POS Toko Tani Makmur.

Lakukan:
1. Buat file package.json dengan semua dependencies yang dibutuhkan
2. Buat tailwind.config.ts dengan custom colors (primary: #16a34a, dan design tokens lainnya)
3. Buat globals.css dengan CSS variables untuk design system
4. Setup shadcn/ui components.json
5. Buat src/lib/supabase/client.ts — Supabase browser client
6. Buat src/lib/supabase/server.ts — Supabase server client (SSR)
7. Buat src/middleware.ts — proteksi route & refresh session
8. Buat src/types/database.ts — TypeScript types dari schema Supabase
9. Buat src/types/app.ts — app-specific types (Cart, Draft, dll)
10. Buat src/stores/authStore.ts — Zustand store untuk auth state
11. Buat src/stores/cartStore.ts — Zustand store untuk POS cart
12. Buat src/stores/uiStore.ts — Zustand store untuk sidebar, modal state

Buat juga src/lib/utils/ dengan file:
- currency.ts: formatCurrency(IDR), parseCurrency
- date.ts: formatDate, formatDateTime, isExpiringSoon
- invoice.ts: generateInvoiceNumber
- excel.ts: parseExcel, generateExcelTemplate

Pastikan semua kode TypeScript strict dan production-ready.
```

---

## PROMPT 2: AUTH & LAYOUT

```
Bangun sistem authentication dan layout utama.

1. Halaman Login (src/app/(auth)/login/page.tsx):
   - Form login: email + password dengan validasi Zod
   - Tampilan: card centered, logo toko, nama "Toko Tani Makmur"
   - Loading state saat submit
   - Error message yang user-friendly
   - Redirect ke /dashboard setelah login sukses
   - Gunakan Supabase Auth untuk signInWithPassword

2. Layout Dashboard (src/app/(dashboard)/layout.tsx):
   - Sidebar navigasi (collapsible, width 240px → 64px collapsed)
   - Menu items dengan icons (lucide-react):
     * Dashboard (LayoutDashboard)
     * POS (ShoppingCart)
     * Penjualan (Receipt)
     * Pembelian > PO + GRN (ShoppingBag)
     * Produk (Package)
     * Pelanggan (Users)
     * Supplier (Truck)
     * Kategori (Tag)
     * Satuan (Ruler)
     * Stok > Pergerakan + Opname (Warehouse)
     * Laporan (BarChart3)
     * Pengguna (UserCog)
     * Hak Akses (Shield)
     * Pengaturan (Settings)
   - Permission-based menu visibility
   - Active route highlight
   - TopNav: breadcrumb kiri, user avatar + nama + dropdown (profil, logout) kanan
   - Mobile: sidebar sebagai drawer
   - Protect route: redirect ke /login jika tidak autentikasi

3. src/components/layout/Sidebar.tsx
4. src/components/layout/TopNav.tsx
5. src/hooks/usePermissions.ts — hook untuk cek permission

Gunakan CSS variables untuk theming, dan pastikan accessible (keyboard navigable, proper ARIA).
```

---

## PROMPT 3: MASTER DATA — KATEGORI, UNIT, SUPPLIER

```
Bangun modul master data: Kategori, Satuan (Unit), dan Supplier.

=== KATEGORI ===
File: src/app/(dashboard)/categories/page.tsx

Fitur:
- Tabel dengan TanStack Table: nama, kode, warna (dot), metode stok (FIFO/FEFO), status, aksi
- Search, filter status, sort
- Button "Tambah Kategori" → Dialog form
- Form: kode (auto dari nama), nama, deskripsi, pilih warna (color picker palette 12 warna), pilih icon (lucide icons), metode stok (radio: FIFO/FEFO)
- Edit (ikon pensil), Delete dengan konfirmasi
- Validasi Zod: nama wajib, kode unik
- Toast success/error
- Loading skeleton

=== SATUAN ===
File: src/app/(dashboard)/units/page.tsx

Fitur:
- Tabel: nama, simbol, deskripsi, status, aksi
- CRUD via Dialog
- Form: nama, simbol, deskripsi
- Toggle aktif/non-aktif

=== SUPPLIER ===
File: src/app/(dashboard)/suppliers/page.tsx

Fitur:
- Tabel: kode, nama, PIC, HP, email, status, aksi
- Search real-time, filter status
- Form lengkap di Sheet (slide-in panel kanan):
  * Info Utama: kode (auto), nama perusahaan, nama PIC
  * Kontak: HP, email, alamat
  * Bank: nama bank, nomor rekening, nama pemilik rekening
  * Catatan
- Halaman detail supplier: src/app/(dashboard)/suppliers/[id]/page.tsx
  * Info supplier + daftar produk yang disupply + statistik pembelian
- Konfirmasi hapus dengan cek apakah ada produk aktif

Buat juga hooks:
- src/hooks/useCategories.ts
- src/hooks/useUnits.ts
- src/hooks/useSuppliers.ts

Semua menggunakan Supabase realtime subscription untuk auto-refresh.
```

---

## PROMPT 4: MANAJEMEN PRODUK

```
Bangun modul manajemen produk yang komprehensif.

File: src/app/(dashboard)/products/

=== LIST PRODUK ===
page.tsx:
- Toggle view: Grid (kartu produk dengan gambar) dan Tabel
- Filter: kategori (chip/tab), supplier, status, stok rendah alert, hampir expired
- Search debounce 300ms
- Tiap kartu produk: gambar, nama, kode, kategori, harga jual, stok (dengan warna: merah<min, kuning<2x min, hijau normal)
- Pagination atau infinite scroll
- Bulk actions: ekspor, nonaktifkan
- Button: "+ Produk" (dropdown: Tambah Single, Input Batch, Import Excel)

=== FORM PRODUK SINGLE ===
new/page.tsx dan [id]/edit/page.tsx:
Form dengan Tabs:
1. Tab "Informasi Dasar":
   - Kode produk (auto-generate format: [KODE_KATEGORI]-XXXX, bisa override)
   - Nama produk (required)
   - Barcode (optional)
   - Kategori (select dengan search)
   - Deskripsi (textarea)
   - Status aktif
   - Upload gambar: drag & drop zone, preview grid, hapus per foto, max 5, accepted: jpg/png/webp, max 2MB each

2. Tab "Harga & Stok":
   - Satuan dasar (select dari units)
   - Harga beli (currency input dengan format Rp)
   - Harga jual (currency input)
   - Stok awal (number)
   - Stok minimal (number, trigger alert)

3. Tab "Multi-Satuan":
   - Tabel satuan konversi produk ini
   - Kolom: satuan, konversi (1 [satuan] = X [satuan dasar]), harga beli, harga jual, is_purchase, is_selling
   - Add row, edit inline, hapus row
   - Contoh: 1 Karton = 12 Botol, harga beli karton = 120000

4. Tab "Supplier":
   - List supplier yang bisa supply produk ini
   - Add supplier: pilih dari dropdown, isi harga beli supplier, kode produk di supplier (optional), mark as primary
   - Remove supplier

=== INPUT BATCH ===
batch/page.tsx:
- Form tabel spreadsheet-like: add row, remove row
- Kolom per row: kode*, nama*, kategori, satuan dasar, harga beli*, harga jual*, stok awal, min stok
- Validasi per baris (highlight baris error)
- Preview total produk yang akan ditambah
- Submit semua sekaligus

=== IMPORT EXCEL ===
import/page.tsx:
- Step wizard: 1. Upload → 2. Mapping kolom → 3. Preview & Validasi → 4. Import
- Step 1: Drag & drop .xlsx/.xls file, atau tombol browse
- Step 2: Mapping kolom Excel ke field produk (auto-detect jika header cocok)
- Step 3: Tabel preview dengan highlight baris error (warna merah) dan info error per baris
- Step 4: Konfirmasi jumlah produk sukses/gagal → import → progress bar
- Download template Excel

=== DETAIL PRODUK ===
[id]/page.tsx:
- Info lengkap produk
- Tab "Batch Stok": list semua batch aktif (received_date, expire_date, qty awal, qty sisa, status) - FIFO/FEFO order
- Tab "Pergerakan Stok": riwayat masuk/keluar
- Tab "Supplier": daftar supplier produk ini

Buat hooks: src/hooks/useProducts.ts dengan:
- useProducts(filters) — list dengan filter
- useProduct(id) — single
- useCreateProduct() 
- useUpdateProduct()
- useDeleteProduct()
- useBatchCreateProducts()
- useImportProducts()
```

---

## PROMPT 5: PELANGGAN

```
Bangun modul manajemen pelanggan.

File: src/app/(dashboard)/customers/

=== LIST PELANGGAN ===
page.tsx:
- Tabel: kode, nama, NIK, HP, kecamatan, kabupaten, saldo hutang (merah jika > 0), status
- Filter: kabupaten (select), kecamatan (select, dependent ke kabupaten), status, ada hutang
- Search: nama, NIK, HP
- Button: "+ Pelanggan", "Import Excel"
- Export Excel

=== FORM PELANGGAN ===
Sheet panel (bukan halaman baru, kecuali detail):
- NIK (format: XXXX-XXXX-XXXX-XXXX atau bebas)
- Nama lengkap (required)
- Alamat lengkap
- Desa (text)
- Kecamatan (text)
- Kabupaten (text dengan autocomplete dari data yang sudah ada)
- No. HP
- Email (optional)
- Batas Kredit (currency input, default 0 = tidak ada kredit)
- Catatan

=== DETAIL PELANGGAN ===
[id]/page.tsx:
- Info pelanggan
- Summary: total transaksi, total nilai, saldo hutang
- Tab "Riwayat Transaksi": tabel dengan tanggal, invoice, items, total, status pembayaran
  * Klik transaksi → expand detail items
- Tab "Hutang": detail hutang per transaksi (jika kredit)
- Tombol edit profil

=== IMPORT EXCEL ===
import/page.tsx (modal/drawer):
- Sama dengan alur import produk
- Template sesuai format gambar yang diberikan: NIK, Nama, Alamat, Desa, Kecamatan, Kabupaten
- Plus kolom: HP, Email, Batas Kredit
- Deduplikasi berdasarkan NIK atau nama+HP
```

---

## PROMPT 6: POS — TRANSAKSI PENJUALAN

```
Bangun halaman POS (Point of Sale) yang lengkap dan optimal untuk kasir.

File: src/app/(dashboard)/pos/page.tsx

=== LAYOUT POS ===
Layout 3-panel:
- Kiri (flex-1): Panel Produk
- Tengah (w-96): Panel Keranjang + Pelanggan
- Kanan (w-80): Panel Pembayaran

Mobile: bottom tabs / stack layout

=== PANEL PRODUK (Kiri) ===
- Header: search bar (autofocus, dengan icon scan barcode), filter kategori (horizontal scroll chips)
- Grid produk 3 kolom: gambar, nama, kode, harga jual, badge stok
- Indikator stok: "Stok: X [satuan]", merah jika < min_stok
- Klik produk:
  * Jika satu satuan → langsung tambah ke keranjang qty 1
  * Jika multi-satuan → popup pilih satuan → tambah
- Produk stok 0 → disabled (grayed out)
- Loading skeleton, empty state

=== PANEL KERANJANG (Tengah) ===
Header:
- Pilih pelanggan: searchable combobox (nama/HP/NIK), opsional (bisa "Umum")
- Jika pelanggan dipilih dengan hutang: warning badge merah "Hutang: Rp X"
- Nomor invoice (auto, tampil saja)
- Tanggal (auto, tampil)
- Tombol draft: simpan sebagai draft (ikon bookmark)

Item keranjang:
- List scrollable
- Per item: checkbox (bulk delete), gambar kecil, nama produk, satuan
- Qty: tombol (-) input angka (+), min 1
- Harga per unit (bisa edit inline untuk kasir dengan permission)
- Diskon item: toggle → input % atau nominal
- Subtotal item
- Tombol hapus (X)

Riwayat Pelanggan (collapsible, muncul jika ada pelanggan dipilih):
- Accordion "Riwayat Pembelian"
- List 5 transaksi terakhir: tanggal, invoice, total
- Klik → expand items: nama produk, qty, harga
- Checkbox item → tombol "Tambah ke Keranjang"

Footer keranjang:
- Subtotal
- Diskon transaksi (input % atau nominal)
- Pajak (jika aktif di settings)
- Total (bold, besar)

=== PANEL PEMBAYARAN (Kanan) ===
Grand Total display (besar, prominent)

Tabs: Tunai | Transfer | Kredit | Split

Tab TUNAI:
- Quick amount buttons: Rp 10.000, 20.000, 50.000, 100.000, 200.000, custom
- Tombol "Uang Pas" → auto-fill dengan total
- Input "Jumlah Bayar" (currency input, editable)
- Display "Kembalian: Rp X" (real-time, merah jika kurang bayar)

Tab TRANSFER:
- Select bank (BCA, BRI, BNI, Mandiri, dll + custom)
- Input no. referensi/kode transfer
- Upload bukti transfer (opsional, drag & drop kecil)

Tab KREDIT:
- Display batas kredit & saldo hutang pelanggan
- Warning jika melebihi batas
- Input DP (opsional, default 0)
- Sisa kredit = total - DP
- Konfirmasi "Tambah ke hutang pelanggan"

Tab SPLIT:
- Tambah metode (+): pilih metode, input nominal
- Total terbayar vs grand total
- Validasi: total semua metode = grand total

Tombol "BAYAR" (besar, disabled jika tidak valid):
- Confirm dialog singkat
- Proses: FIFO/FEFO allocation → update batch → create transaction → update customer balance
- Success: tampilkan receipt preview modal

=== RECEIPT PREVIEW MODAL ===
Tampilkan preview struk:
- Logo & nama toko
- Tanggal, nomor invoice, kasir
- Nama pelanggan
- List items: nama, qty, harga, subtotal
- Diskon, pajak, total
- Pembayaran, kembalian
- Footer: terima kasih

Tombol: Cetak (print browser) | Download PDF | Tutup + Transaksi Baru

=== DRAFT FUNCTIONALITY ===
- Floating button "Draft" dengan badge jumlah
- Drawer dari kanan: list draft (nama/waktu, total, pelanggan)
- Resume: load draft ke keranjang (tanya jika keranjang sudah ada isi)
- Hapus draft

=== RIWAYAT PENJUALAN ===
File: src/app/(dashboard)/sales/page.tsx
- Tabel transaksi dengan filter lengkap
- Export Excel/PDF
- Detail transaksi: header + items + payment info
- Print/download invoice
- Batalkan transaksi (dengan konfirmasi + reversal stok)

Buat:
- src/hooks/useCart.ts — cart logic
- src/hooks/useSales.ts — sales transactions
- src/hooks/useFifoFefo.ts — FIFO/FEFO allocation logic
- src/components/pos/ProductGrid.tsx
- src/components/pos/Cart.tsx
- src/components/pos/PaymentPanel.tsx
- src/components/pos/ReceiptPreview.tsx
- src/components/pos/DraftDrawer.tsx
- src/components/pos/CustomerHistoryPanel.tsx
```

---

## PROMPT 7: PEMBELIAN (PO & GRN)

```
Bangun modul pembelian: Purchase Order dan Goods Receipt Note.

=== PURCHASE ORDER ===
File: src/app/(dashboard)/purchases/orders/

list/page.tsx:
- Tabel: no PO, supplier, tanggal, exp. delivery, total, status badge, aksi
- Filter: supplier, status, tanggal range
- Status badge: draft (abu), submitted (biru), partial (kuning), done (hijau), cancelled (merah)
- Tombol "+ Buat PO"
- Detail: klik baris ke halaman detail

new/page.tsx dan [id]/page.tsx:
Header form:
- Supplier (select + search, required)
- Tanggal PO (date picker, default today)
- Expected delivery date (date picker, optional)
- Catatan

Panel Pilih Produk:
- Tombol "+ Tambah Produk" → buka Modal/Drawer pencarian
- Modal pencarian produk:
  * Search by nama/kode
  * LIST produk diurutkan: STOK TERENDAH DI ATAS (highlight merah jika < min_stok)
  * Tampilkan: nama, stok saat ini, min stok, satuan, harga beli terakhir, supplier utama
  * MULTI-SELECT: checkbox tiap produk
  * Tombol "Tambah yang Dipilih (X)" → tambah semua ke list PO
  * Jika produk dari supplier berbeda: warning "Produk ini dari supplier berbeda, akan dibuat PO terpisah"

Tabel item PO:
- Kolom: nama produk, supplier, satuan, qty ordered (input), harga (input, default dari product_suppliers), subtotal
- Hapus item
- Footer: subtotal, pajak (optional), total

Auto-grouping preview:
- Jika ada produk dari multiple supplier:
  * Tampilkan preview: "Akan dibuat X nomor PO:"
  * List per supplier: [Supplier A]: 3 produk, total Rp X
  * [Supplier B]: 2 produk, total Rp Y

Submit PO:
- Generate nomor PO per supplier: PO-[SUPPLIER_CODE]-YYYYMMDD-XXXX
- Konfirmasi dialog dengan summary
- Set status = 'submitted'

=== GOODS RECEIPT NOTE (GRN) ===
File: src/app/(dashboard)/purchases/receipts/

Di detail PO: tombol "Terima Barang" → buka form GRN

new/page.tsx:
- Nomor GRN (auto: GRN-YYYYMMDD-XXXX)
- Referensi PO (auto-fill dari PO)
- Supplier (auto-fill)
- Tanggal terima (date picker, default today)
- Upload bukti penerimaan (drag & drop, multi-file, foto/PDF, tampilkan preview)

Tabel penerimaan:
- Kolom: nama produk, qty dipesan, QTY DITERIMA (input, bisa < qty dipesan), satuan, harga, subtotal
- Field tambahan per item (expandable row atau inline):
  * Tanggal kadaluarsa (date, OPTIONAL) — untuk FEFO
  * Nomor batch (auto-generate atau isi manual)
  * Catatan item
- Indikator partial: jika qty diterima < qty dipesan → badge "Partial"

Submit GRN:
- Validasi: qty diterima tidak boleh 0
- Proses: create product_batches per item → update remaining_qty produk → create stock_movements → update PO status (partial/complete)
- Konfirmasi dialog
- Toast sukses + redirect ke detail GRN

Detail GRN:
- Info header
- Tabel items dengan status
- Foto bukti penerimaan (gallery)
- Download PDF GRN

Buat:
- src/hooks/usePurchases.ts
- src/components/purchases/POForm.tsx
- src/components/purchases/ProductSelector.tsx (low-stock sorted)
- src/components/purchases/GRNForm.tsx
```

---

## PROMPT 8: LAPORAN & DASHBOARD

```
Bangun modul laporan dan dashboard analytics.

=== DASHBOARD ===
File: src/app/(dashboard)/page.tsx

Layout grid:
Row 1 - KPI Cards (4 kolom):
- Penjualan Hari Ini: total revenue + jumlah transaksi
- Penjualan Bulan Ini: revenue + perbandingan bulan lalu (% naik/turun)
- Produk Stok Rendah: jumlah produk + link ke detail
- Piutang Total: total hutang pelanggan aktif

Row 2 - Charts (2 kolom):
- Grafik bar: Penjualan 30 Hari Terakhir (Recharts BarChart, hover tooltip)
- Grafik donut: Penjualan per Kategori (Recharts PieChart)

Row 3 - Alert Panels (2 kolom):
- Panel Stok Rendah: list produk dengan stok < min_stok, badge merah
- Panel Akan Expired: list produk expired < 30 hari, badge kuning/merah

Row 4 - Tables (2 kolom):
- Top 5 Produk Terlaris bulan ini (nama, qty terjual, nilai)
- 5 Transaksi Terbaru (waktu, invoice, pelanggan, total)

=== LAPORAN PENJUALAN ===
File: src/app/(dashboard)/reports/sales/page.tsx

Filter bar:
- Date range picker (preset: Hari Ini, 7 Hari, 30 Hari, Bulan Ini, Custom)
- Filter kasir (select)
- Filter pelanggan (search)
- Filter metode bayar
- Tombol "Terapkan", "Reset", "Export Excel", "Export PDF"

Summary cards: total transaksi, total revenue, rata-rata per transaksi, laba kotor

Grafik trend penjualan (line chart)

Tabel detail transaksi:
- Tanggal, invoice, pelanggan, kasir, item count, subtotal, diskon, total, metode, status
- Expandable row: detail item per transaksi
- Sort semua kolom

=== LAPORAN PERGERAKAN STOK ===
File: src/app/(dashboard)/reports/stock/page.tsx

Filter: produk (search), kategori, tipe gerakan, tanggal range

Tabel: tanggal, produk, tipe (badge warna), referensi, qty masuk, qty keluar, saldo stok
Color coding tipe: purchase_in (hijau), sale_out (biru), adjustment_in/out (kuning), return (abu)

FIFO/FEFO trace: filter per produk → tampilkan batch info per gerakan

=== LAPORAN KADALUARSA ===
File: src/app/(dashboard)/reports/expiry/page.tsx

Filter: rentang hari (7, 14, 30, 60, 90, custom)

Tabel: produk, kategori, batch, tgl terima, tgl expired, sisa hari, qty tersisa
Color coding: < 7 hari = merah, 7-30 = kuning, > 30 = hijau

=== LAPORAN LABA RUGI ===
File: src/app/(dashboard)/reports/profit/page.tsx

- Revenue, HPP (dari purchase_price snapshot), Laba Kotor, Margin %
- Per produk/kategori
- Grafik

Buat semua laporan dengan:
- Export ke Excel (SheetJS)
- Export ke PDF (@react-pdf/renderer)
- Print (window.print dengan CSS)

Buat: src/hooks/useReports.ts
Buat: src/components/reports/ReportFilters.tsx
Buat: src/components/reports/ExportButton.tsx
Buat: src/lib/pdf/InvoiceTemplate.tsx
Buat: src/lib/pdf/ReportTemplate.tsx
```

---

## PROMPT 9: PENGATURAN & HAK AKSES

```
Bangun modul pengaturan aplikasi dan manajemen hak akses.

=== PENGATURAN ===
File: src/app/(dashboard)/settings/page.tsx

Tab-based layout:

Tab "Informasi Toko":
- Upload logo (drag & drop, preview)
- Nama toko, alamat, HP, email, NPWP
- Preview header struk

Tab "Dokumen & Nomor":
- Format nomor invoice (prefix, separator, panjang urutan, preview example)
- Format nomor PO
- Format nomor GRN

Tab "Inventori & Stok":
- Metode default: radio FIFO / FEFO
- Per-kategori override (tabel: kategori, metode)
- Threshold alert stok minimum (global %)
- Hari warning sebelum expired (input number)

Tab "Pajak":
- Toggle PPN aktif/non-aktif
- Rate % (default 11)
- Label pajak (custom nama)

Tab "Tampilan":
- Timezone (select)
- Format tanggal (DD/MM/YYYY, YYYY-MM-DD, dll)
- Format mata uang (separator ribuan, desimal)

Tab "Struk/Receipt":
- Footer text
- Toggle: tampilkan kasir, tampilkan logo, tampilkan pajak detail
- Preview struk mini

Tombol "Simpan Pengaturan" di tiap tab

=== MANAJEMEN PENGGUNA ===
File: src/app/(dashboard)/users/page.tsx

Tabel: avatar, nama, email, role badge, status badge, last login, aksi
Filter: role, status
Form tambah/edit (Sheet panel):
- Nama lengkap, email, password (add) / reset password (edit)
- Role (multi-select atau single)
- Status aktif/non-aktif
- Avatar upload

=== MANAJEMEN HAK AKSES ===
File: src/app/(dashboard)/roles/page.tsx

List roles dengan jumlah user per role

Form role baru: nama, display name, deskripsi

Permission matrix builder:
- Tabel: baris = modul (Dashboard, Produk, Pelanggan, Supplier, Penjualan, Pembelian, Stok, Laporan, Pengguna, Hak Akses, Pengaturan)
- Kolom = actions (View, Create, Edit, Delete + aksi spesifik)
- Checkbox per cell
- "Pilih Semua" per baris dan per kolom
- System roles (admin, dll): tidak bisa dihapus, bisa diedit permission (kecuali admin)

Preview summary permission role

Buat: src/hooks/useSettings.ts
Buat: src/hooks/useUsers.ts
Buat: src/hooks/useRoles.ts
```

---

## PROMPT 10: ACCESSIBILITY & RESPONSIVE POLISH

```
Lakukan audit dan implementasi WCAG 2.1 AA dan responsive design.

1. WCAG Checklist:
   - Contrast ratio: audit semua text/background, pastikan ≥ 4.5:1 (normal text), ≥ 3:1 (large text)
   - Focus indicators: tambah custom focus ring yang visible di semua interactive elements
   - ARIA labels: tambah aria-label, aria-describedby di semua form fields, buttons, icons
   - Keyboard navigation: semua fitur bisa diakses tanpa mouse
   - Screen reader: semantic HTML, proper heading hierarchy (h1→h2→h3)
   - Error handling: form errors terhubung ke input via aria-describedby
   - Live regions: aria-live untuk toast, loading status, cart updates
   - Skip nav: tambah skip-to-main-content link di top
   - Alt text: semua images punya alt text deskriptif

2. Responsive Design:
   - Audit semua halaman di 375px, 768px, 1280px, 1440px
   - POS halaman: mobile layout (full cart mode vs full products mode, toggle)
   - Tabel: horizontal scroll di mobile, atau card view switch
   - Dialog/Sheet: full-screen di mobile
   - Sidebar: drawer di mobile
   - Charts: responsive dengan ReferenceLine

3. Performance:
   - Tambah loading skeleton ke semua data fetch
   - Implement virtual scrolling di list produk > 100 item (TanStack Virtual)
   - Image lazy loading (Next.js Image dengan priority untuk above-fold)
   - Debounce semua search input (300ms)
   - Memoize komponen berat (React.memo, useMemo, useCallback)

4. Error States:
   - Error boundary di semua major sections
   - Empty state illustrations (SVG) dengan CTA button
   - 404 dan 500 custom pages
   - Offline detection & graceful degradation

5. Micro-interactions:
   - Button press animation (scale)
   - Cart item slide-in animation (framer-motion atau CSS)
   - Number counter animation untuk KPI dashboard
   - Smooth sidebar collapse transition
```

---

## PROMPT KHUSUS: FIFO/FEFO ENGINE

```
Implementasi engine FIFO/FEFO yang robust untuk manajemen stok.

File: src/lib/inventory/fifoFefo.ts dan src/hooks/useFifoFefo.ts

Implement fungsi-fungsi berikut:

1. allocateBatches(params: {
     productId: string,
     quantity: number,
     method: 'FIFO' | 'FEFO'
   }): Promise<BatchAllocation[]>
   
   - Query product_batches WHERE status = 'active' AND remaining_qty > 0
   - Sort: FEFO → expire_date ASC (NULL last), FIFO → received_date ASC
   - Iterasi batch: ambil qty yang dibutuhkan, kurangi dari remaining
   - Return: array [{batchId, batchNumber, quantityTaken, purchasePrice, expireDate}]
   - Throw jika total available < requested quantity

2. deductBatchStock(allocations: BatchAllocation[], supabase: SupabaseClient): Promise<void>
   - Update remaining_qty di setiap batch
   - Set status = 'exhausted' jika remaining_qty = 0
   - Insert ke stock_movements

3. receiveBatch(params: {
     productId: string,
     grnItemId: string,
     quantity: number,
     purchasePrice: number,
     receivedDate: Date,
     expireDate?: Date,
     batchNumber?: string
   }): Promise<ProductBatch>
   - Insert ke product_batches
   - Auto-generate batch number jika tidak ada
   - Insert ke stock_movements (purchase_in)
   - Update products.current_stock

4. getProductAvailableStock(productId: string): Promise<{
     totalStock: number,
     batches: BatchInfo[],
     hasExpiringSoon: boolean,
     earliestExpiry: Date | null
   }>

5. checkStockSufficiency(items: CartItem[]): Promise<StockCheckResult[]>
   - Untuk pre-check sebelum proses pembayaran
   - Return: tiap item + available_stock + is_sufficient

Juga buat:
- src/lib/inventory/stockMovement.ts — helper untuk logging stock_movements
- Supabase function wrapper yang memanggil get_product_batches_fifo_fefo()

Pastikan semua operasi deduct stok menggunakan database transaction (Supabase RPC) untuk menghindari race condition.
```

---

## TEMPLATE KOMPONEN SHARED

```
Buat shared components yang digunakan di seluruh aplikasi:

1. src/components/shared/DataTable.tsx
   - Wrapper TanStack Table dengan: pagination, sort, filter global, column visibility
   - Loading skeleton, empty state
   - Props: columns, data, isLoading, onRowClick

2. src/components/shared/CurrencyInput.tsx
   - Input dengan format Rp otomatis
   - Accepts: value, onChange, min, max, disabled
   - Format saat blur, parse saat fokus

3. src/components/shared/ImageUpload.tsx
   - Drag & drop zone dengan react-dropzone
   - Preview grid dengan hapus per foto
   - Upload ke Supabase Storage
   - Props: value (URLs), onChange, maxFiles, bucket

4. src/components/shared/ExcelImport.tsx
   - Reusable import wizard
   - Props: templateUrl, columns (mapping config), onImport
   - Step: upload → preview+validate → confirm

5. src/components/shared/ConfirmDialog.tsx
   - Generic confirmation dialog
   - Props: open, onClose, onConfirm, title, description, variant (danger/warning/info)
   - Loading state saat onConfirm

6. src/components/shared/StatusBadge.tsx
   - Badge dengan warna per status
   - Support: transaction_status, po_status, batch_status

7. src/components/shared/DateRangePicker.tsx
   - Date range picker dengan preset: Hari ini, 7 hari, 30 hari, Bulan ini, Custom

8. src/components/shared/EmptyState.tsx
   - SVG illustration + title + description + optional CTA
   - Variants: no-data, no-search-results, error, no-permission
```
