# ✅ TASKS — Toko Tani Makmur POS
**Project:** Toko Tani Makmur POS System  
**Stack:** Next.js 16 + TypeScript + Tailwind + Supabase  
**Methodology:** Sprint-based agile
**Status update:** Sprint 3, 4, dan 5 sudah diimplementasikan di codebase saat ini. Checklist di bawah dipertahankan sebagai roadmap historis dan referensi penambahan lanjutan.

---

## 🚀 SPRINT 0 — Project Setup (3 hari)

### S0-1: Initialize Project
- [ ] `npx create-next-app@latest toko-tani-makmur-pos --typescript --tailwind --app --src-dir`
- [ ] Install dependencies: shadcn/ui, zustand, react-hook-form, zod, @supabase/supabase-js, @supabase/ssr
- [ ] Install: tanstack/react-table, recharts, xlsx, react-dropzone, date-fns, lucide-react, sonner
- [ ] Install: @react-pdf/renderer, react-to-print
- [ ] Setup shadcn/ui: `npx shadcn@latest init`
- [ ] Add shadcn components: button, input, select, dialog, table, form, card, badge, tabs, drawer, skeleton, dropdown-menu, command, popover, calendar, toast, sheet, separator, alert, progress, switch, checkbox, radio-group, textarea, tooltip, avatar, label, scroll-area

### S0-2: Supabase Setup
- [ ] Buat project baru di Supabase
- [ ] Jalankan `DATABASE_SCHEMA.sql` di SQL Editor Supabase
- [ ] Setup Supabase Storage bucket: `product-images`, `grn-proofs`, `import-files`
- [ ] Konfigurasi Storage policies
- [ ] Setup `.env.local` dengan keys Supabase
- [ ] Test koneksi Supabase dari Next.js

### S0-3: Project Structure
- [ ] Buat folder structure sesuai `PROJECT_STRUCTURE.md`
- [ ] Setup Supabase client utils (`src/lib/supabase/client.ts`, `server.ts`, `middleware.ts`)
- [ ] Setup types dari Supabase schema (`src/types/database.ts`)
- [ ] Setup Zustand stores: auth, cart, ui
- [ ] Setup middleware Next.js untuk auth protection
- [ ] Setup design tokens & theme (Tailwind config + CSS vars)

### S0-4: Authentication UI
- [ ] Halaman Login (`/login`)
- [ ] Form login dengan validasi Zod
- [ ] Redirect setelah login berdasarkan role
- [ ] Protected route wrapper
- [ ] Logout functionality
- [ ] Loading state & error handling

---

## 📦 SPRINT 1 — Master Data (1 minggu)

### S1-1: Layout & Navigation
- [ ] Sidebar navigation dengan collapse state
- [ ] Top navbar (user info, notifikasi, logout)
- [ ] Breadcrumb component
- [ ] Mobile responsive navigation (hamburger menu)
- [ ] Active route indicator
- [ ] Permission-based menu visibility

### S1-2: Kategori
- [ ] Halaman list kategori dengan TanStack Table
- [ ] Filter, sort, pagination
- [ ] Form tambah/edit kategori (Dialog/Sheet)
- [ ] Pilih warna & icon kategori
- [ ] Setting stock method (FIFO/FEFO) per kategori
- [ ] Konfirmasi hapus
- [ ] Toast notifications

### S1-3: Unit Satuan
- [ ] Halaman list unit/satuan
- [ ] Form CRUD unit (nama, simbol, deskripsi)
- [ ] Validasi nama unik
- [ ] Toggle aktif/non-aktif

### S1-4: Supplier
- [ ] Halaman list supplier dengan search & filter
- [ ] Form tambah/edit supplier (nama, PIC, alamat, HP, email, bank)
- [ ] Halaman detail supplier: info + daftar produk yang disupply
- [ ] Konfirmasi hapus dengan cek dependensi produk

### S1-5: Produk — Core
- [ ] Halaman list produk: grid view & table view
- [ ] Filter: kategori, supplier, status, stok rendah
- [ ] Search real-time dengan debounce
- [ ] Form tambah produk single:
  - [ ] Tab Info Dasar: kode (auto-generate), nama, deskripsi, kategori, gambar upload drag&drop
  - [ ] Tab Harga & Stok: harga beli, harga jual, stok awal, min stok, satuan dasar
  - [ ] Tab Satuan: tambah/edit/hapus satuan konversi (konversi, harga beli, harga jual)
  - [ ] Tab Supplier: assign supplier, harga beli per supplier
- [ ] Edit produk (semua tab)
- [ ] Upload gambar: drag & drop, preview, hapus, reorder, simpan ke Supabase Storage
- [ ] Halaman detail produk: info lengkap + batch stok + riwayat pergerakan

### S1-6: Produk — Batch & Import
- [ ] Batch input produk: form tabel multi-row dengan add row/remove row
- [ ] Validasi batch input (kode unik, harga wajib)
- [ ] Import Excel produk: drag & drop, parsing, preview tabel, error highlighting, konfirmasi import
- [ ] Download template Excel produk
- [ ] Export produk ke Excel

---

## 👤 SPRINT 2 — Pengguna, Pelanggan, Hak Akses (1 minggu)

### S2-1: Pelanggan
- [ ] Halaman list pelanggan dengan TanStack Table
- [ ] Filter: kabupaten, kecamatan, status kredit
- [ ] Search by nama, NIK, HP
- [ ] Form tambah/edit pelanggan: NIK, nama, alamat (desa, kecamatan, kabupaten), HP, email, batas kredit
- [ ] Import Excel pelanggan: drag & drop, preview, error report
- [ ] Download template Excel pelanggan
- [ ] Halaman detail pelanggan: info + riwayat transaksi + saldo hutang
- [ ] Export pelanggan ke Excel

### S2-2: Manajemen Pengguna
- [ ] Halaman list pengguna: nama, email, role, status
- [ ] Form tambah pengguna: nama, email, password, role, foto
- [ ] Edit pengguna
- [ ] Reset password
- [ ] Toggle status aktif/non-aktif
- [ ] Konfirmasi hapus pengguna

### S2-3: Manajemen Hak Akses
- [ ] Halaman list roles
- [ ] Form tambah/edit role: nama, deskripsi
- [ ] Matrix permission builder: tabel modul × aksi dengan checkbox
- [ ] Assign role ke user
- [ ] Preview permission summary per role
- [ ] Role system (admin, manager, kasir, gudang, akuntan) tidak bisa dihapus

---

## 🛒 SPRINT 3 — Transaksi Penjualan (1.5 minggu)

### S3-1: POS Layout
- [ ] Layout POS 3-panel: daftar produk | keranjang | pembayaran
- [ ] Responsive: tablet-optimized
- [ ] Keyboard shortcuts (F1 buka search, Del hapus item, F10 bayar, Esc cancel)

### S3-2: Pencarian & Pilih Produk
- [ ] Panel produk dengan grid card
- [ ] Filter kategori (tab/chip)
- [ ] Search produk real-time
- [ ] Tampilkan: nama, kode, harga jual, stok tersedia, gambar
- [ ] Indikator stok: warna merah jika di bawah min stok
- [ ] Klik produk → pilih satuan (jika multi-satuan) → masuk keranjang

### S3-3: Keranjang Belanja
- [ ] List item keranjang: nama, satuan, qty (edit inline), harga, diskon item, subtotal
- [ ] +/- quantity, input langsung qty
- [ ] Hapus item
- [ ] Diskon per-item (persen atau nominal)
- [ ] Diskon total transaksi
- [ ] Auto-calc subtotal, total setelah diskon, pajak (jika aktif), grand total
- [ ] Validasi stok tidak melebihi tersedia

### S3-4: Pelanggan & Riwayat
- [ ] Dropdown select/search pelanggan di header
- [ ] Panel riwayat pembelian pelanggan (collapsible)
- [ ] Timeline transaksi lalu (tanggal, invoice, total)
- [ ] Klik transaksi → expand detail item
- [ ] Checkbox item → "Tambah ke Keranjang"
- [ ] Notifikasi jika pelanggan punya hutang

### S3-5: Informasi Transaksi
- [ ] Auto-generate nomor invoice
- [ ] Tanggal & waktu auto (bisa override untuk manager)
- [ ] Catatan transaksi

### S3-6: Pembayaran
- [ ] Tab: Tunai | Transfer | Kredit | Split
- [ ] **Tunai:** input nominal bayar, tombol "Uang Pas" (isi otomatis = total), hitung kembalian real-time
- [ ] Quick nominal buttons: 50rb, 100rb, 200rb, custom
- [ ] **Transfer:** pilih bank (dropdown), input no. referensi, upload bukti transfer (opsional)
- [ ] **Kredit:** tampilkan batas kredit & saldo hutang, input DP (opsional), konfirmasi kredit
- [ ] **Split:** tambah multiple metode, input nominal per metode, validasi total = grand total
- [ ] Konfirmasi pembayaran → proses FIFO/FEFO → update stok → simpan transaksi

### S3-7: Post-Transaksi
- [ ] Preview struk/receipt (sebelum cetak)
- [ ] Print receipt (thermal atau A4)
- [ ] Tombol "Transaksi Baru"
- [ ] Simpan PDF receipt ke storage (opsional)

### S3-8: Draft Transaksi
- [ ] Tombol "Simpan Draft" di POS
- [ ] Input nama draft (opsional)
- [ ] List draft aktif (badge di header POS)
- [ ] Resume draft (load ke keranjang)
- [ ] Hapus draft
- [ ] Max 5 draft aktif bersamaan

### S3-9: Riwayat Penjualan
- [ ] Halaman list transaksi: tanggal, invoice, pelanggan, kasir, total, metode bayar, status
- [ ] Filter: tanggal range, kasir, pelanggan, metode bayar, status
- [ ] Detail transaksi: header + items + pembayaran
- [ ] Print/download invoice
- [ ] Batalkan transaksi (dengan konfirmasi, reverse stok)

---

## 📋 SPRINT 4 — Pembelian & Penerimaan (1 minggu)

### S4-1: Purchase Order
- [x] Halaman list PO: nomor, supplier, tanggal, total, status
- [x] Filter: supplier, status, tanggal range
- [x] Form buat PO:
  - [x] Header: supplier, tanggal, expected delivery, catatan
  - [x] **Pilih produk:** modal/drawer search produk dengan produk terendah stok di atas
  - [x] Multi-select produk (checkbox) dalam 1 sesi pencarian
  - [x] Item list: nama produk, satuan, qty, harga beli, subtotal
  - [x] Edit inline qty & harga per item
  - [x] Hapus item
  - [x] Auto-group per supplier jika ada produk dari supplier berbeda
  - [x] Kalkulasi total
  - [x] Preview sebelum submit: list PO per supplier
  - [x] Generate nomor PO per supplier (PO-[KODE_SUPPLIER]-YYYYMMDD-XXXX)
- [x] Detail PO: items + status penerimaan
- [x] Edit PO (hanya jika status draft)
- [x] Cancel PO
- [x] Print PO

### S4-2: Goods Receipt Note (GRN)
- [x] Buat GRN dari PO (tombol "Terima Barang" di detail PO)
- [x] Form GRN:
  - [x] Header: nomor GRN (auto), referensi PO, tanggal terima, supplier
  - [x] Upload bukti penerimaan: drag & drop multi-file (foto/dokumen)
  - [x] Item list: nama produk, qty dipesan, **qty diterima** (bisa sebagian), harga, subtotal
  - [x] Field tanggal kadaluarsa per item (OPTIONAL, untuk FEFO)
  - [x] Field nomor batch per item (auto-generate atau manual)
  - [x] Catatan per item
  - [x] Catatan umum GRN
- [x] Submit GRN → create product_batches → update stok → update PO status
- [x] Status PO otomatis: Partial (ada yang belum diterima) / Fully Received
- [x] Detail GRN: items + foto bukti
- [x] List GRN dengan filter

---

## 📊 SPRINT 5 — Laporan & Dashboard (1 minggu)

### S5-1: Dashboard
- [ ] KPI cards: penjualan hari ini, minggu ini, bulan ini, total pelanggan
- [ ] Grafik bar: penjualan 30 hari terakhir (Recharts)
- [ ] Grafik pie: penjualan per kategori
- [ ] Alert panel: produk stok < min_stok (merah), produk akan expired < 30 hari (kuning)
- [ ] Tabel top 5 produk terlaris
- [ ] Tabel 5 transaksi terbaru
- [ ] Quick actions: POS baru, PO baru, tambah produk

### S5-2: Laporan Penjualan
- [ ] Filter: tanggal range, kasir, pelanggan, produk, kategori
- [ ] Summary: total transaksi, total item, total revenue, HPP, laba kotor
- [ ] Tabel detail: per transaksi
- [ ] Grafik trend
- [ ] Export Excel & PDF
- [ ] Print

### S5-3: Laporan Pembelian
- [ ] Filter: tanggal range, supplier, produk
- [ ] Summary: total PO, total GRN, total nilai
- [ ] Tabel detail per PO dan GRN
- [ ] Export

### S5-4: Laporan Stok & Pergerakan
- [ ] Laporan stok saat ini: produk, stok, min stok, nilai stok
- [ ] Filter stok rendah, out of stock
- [ ] Laporan pergerakan stok: tanggal, produk, tipe, qty masuk/keluar, saldo
- [ ] Filter: produk, kategori, tipe gerakan, tanggal range
- [ ] FIFO/FEFO trace per produk (riwayat batch)
- [ ] Export Excel & PDF

### S5-5: Laporan Piutang
- [ ] List pelanggan dengan saldo hutang
- [ ] Aging report: < 30 hari, 31-60, 61-90, > 90 hari
- [ ] Detail hutang per pelanggan
- [ ] Export

### S5-6: Laporan Laba Rugi
- [ ] Filter periode
- [ ] Revenue (total penjualan) vs HPP → Laba Kotor
- [ ] Per produk & kategori
- [ ] Grafik laba per periode

### S5-7: Laporan Kadaluarsa
- [ ] Filter: X hari ke depan (7, 14, 30, 60, 90)
- [ ] Tampilkan: produk, batch, tanggal expired, qty tersisa
- [ ] Color coding: merah (< 7 hari), kuning (7-30), hijau (> 30)
- [ ] Export

### S5-8: Laporan Produk Terlaris
- [ ] Ranking produk berdasarkan qty atau nilai penjualan
- [ ] Filter periode & kategori
- [ ] Grafik bar horizontal
- [ ] Export

---

## ⚙️ SPRINT 6 — Stok Opname, Pengaturan & Polish (3 hari)

### S6-1: Stok Opname
- [x] Buat sesi opname baru (pilih kategori atau semua produk)
- [x] Tabel input stok aktual per produk (bandingkan dengan sistem)
- [x] Highlight selisih: hijau (lebih), merah (kurang), abu (sama)
- [x] Submit → generate adjustment & update stok
- [x] Riwayat opname

### S6-2: Pengaturan Aplikasi
- [x] Tab: Informasi Toko (nama, alamat, logo, HP, no. pajak)
- [x] Tab: Nomor Dokumen (format invoice, PO, GRN)
- [x] Tab: Stok & Inventori (default FIFO/FEFO, min stok global)
- [x] Tab: Pajak (PPN aktif/non-aktif, %)
- [x] Tab: Notifikasi (threshold stok, hari sebelum expired)
- [x] Tab: Tampilan (timezone, format tanggal/angka)
- [x] Tab: Printer (thermal receipt settings)
- [x] Save & preview perubahan

### S6-3: UI Polish & Accessibility
- [x] Audit WCAG 2.1 AA: contrast, focus, ARIA
- [x] Skeleton loading untuk semua halaman inti Sprint 6
- [x] Empty states (ilustrasi + CTA)
- [x] Error boundaries
- [x] 404 & 500 pages
- [x] Mobile responsive audit
- [x] Keyboard navigation test
- [x] Performance audit (Lighthouse)
- [x] Loading states & optimistic updates

---

## 🚀 SPRINT 7 — Deployment & UAT (2 hari)

### S7-1: Pre-Deployment
- [x] Environment variables check
- [x] Supabase RLS policies audit
- [x] Build optimization (bundle analyzer)
- [x] SEO meta tags
- [x] Favicon & manifest

### S7-2: Deploy
- [ ] Deploy ke Vercel: `vercel --prod`
- [ ] Custom domain setup (opsional)
- [ ] Vercel environment variables
- [ ] Test semua fitur di production

### S7-3: UAT & Documentation
- [x] UAT checklist per modul
- [x] Bug fixing
- [x] User manual PDF
- [x] Seed data demo

---

## 📁 File & Folder Checklist

```
src/
├── app/
│   ├── (auth)/login/
│   ├── (dashboard)/
│   │   ├── layout.tsx  ← main layout + sidebar
│   │   ├── page.tsx    ← dashboard
│   │   ├── pos/
│   │   ├── sales/
│   │   ├── purchases/
│   │   │   ├── orders/
│   │   │   └── receipts/
│   │   ├── products/
│   │   ├── customers/
│   │   ├── suppliers/
│   │   ├── categories/
│   │   ├── units/
│   │   ├── stock/
│   │   │   ├── movements/
│   │   │   └── opname/
│   │   ├── reports/
│   │   │   ├── sales/
│   │   │   ├── purchases/
│   │   │   ├── stock/
│   │   │   ├── profit/
│   │   │   ├── receivables/
│   │   │   ├── expiry/
│   │   │   └── bestsellers/
│   │   ├── users/
│   │   ├── roles/
│   │   └── settings/
│   └── api/
│       ├── products/
│       ├── sales/
│       ├── purchases/
│       └── reports/
├── components/
│   ├── ui/              ← shadcn/ui auto-generated
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopNav.tsx
│   │   └── Breadcrumb.tsx
│   ├── pos/
│   │   ├── ProductGrid.tsx
│   │   ├── Cart.tsx
│   │   ├── PaymentPanel.tsx
│   │   ├── CustomerPanel.tsx
│   │   └── ReceiptPreview.tsx
│   ├── products/
│   │   ├── ProductForm.tsx
│   │   ├── ProductBatchInput.tsx
│   │   ├── ProductImport.tsx
│   │   └── UnitManager.tsx
│   ├── purchases/
│   │   ├── POForm.tsx
│   │   ├── ProductSelector.tsx
│   │   └── GRNForm.tsx
│   ├── reports/
│   │   ├── ReportFilters.tsx
│   │   ├── ExportButton.tsx
│   │   └── Charts.tsx
│   └── shared/
│       ├── DataTable.tsx
│       ├── ExcelImport.tsx
│       ├── ImageUpload.tsx
│       ├── ConfirmDialog.tsx
│       ├── StatusBadge.tsx
│       └── CurrencyInput.tsx
├── hooks/
│   ├── useProducts.ts
│   ├── useCart.ts
│   ├── useFifoFefo.ts
│   ├── useSales.ts
│   ├── usePurchases.ts
│   └── useReports.ts
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── utils/
│   │   ├── currency.ts
│   │   ├── date.ts
│   │   ├── invoice.ts
│   │   └── excel.ts
│   └── validations/
│       ├── product.ts
│       ├── customer.ts
│       ├── sale.ts
│       └── purchase.ts
├── stores/
│   ├── authStore.ts
│   ├── cartStore.ts
│   └── uiStore.ts
└── types/
    ├── database.ts   ← generated from Supabase
    └── app.ts        ← app-specific types
```

