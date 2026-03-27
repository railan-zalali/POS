# 📄 PRD — Toko Tani Makmur POS System
**Version:** 1.0.0  
**Author:** Senior Engineering Team  
**Date:** 2025  
**Status:** Draft → In Review

---

## 1. 🎯 Executive Summary

**Toko Tani Makmur POS** adalah sistem Point of Sale berbasis web untuk toko pertanian yang menjual pupuk, obat-obatan sawah, benih, dan peralatan berkebun. Sistem ini dirancang untuk mengotomasi transaksi penjualan, pembelian, manajemen stok dengan metode **FIFO/FEFO**, pelaporan komprehensif, dan manajemen multi-user dengan hak akses granular.

---

## 2. 🏗️ Tech Stack

### Frontend
| Layer | Teknologi | Alasan |
|---|---|---|
| Framework | **Next.js 14** (App Router) | SSR/SSG, file-based routing, performance |
| Language | **TypeScript** | Type safety, maintainability |
| Styling | **Tailwind CSS + shadcn/ui** | Rapid UI, accessible components |
| State | **Zustand** | Lightweight, no boilerplate |
| Form | **React Hook Form + Zod** | Validation performa tinggi |
| Table | **TanStack Table v8** | Virtual scrolling, sorting, filter |
| Charts | **Recharts** | Composable, responsive |
| Excel | **xlsx (SheetJS)** | Import/Export Excel |
| PDF | **@react-pdf/renderer** | Cetak invoice & laporan |
| Date | **date-fns** | Manipulasi tanggal FEFO |
| Icons | **Lucide React** | Konsisten & accessible |
| Notifications | **Sonner** | Toast notifications |
| Upload | **react-dropzone** | Drag & drop upload |

### Backend / Database
| Layer | Teknologi | Alasan |
|---|---|---|
| Database | **Supabase (PostgreSQL)** | Realtime, Auth, Storage built-in |
| Auth | **Supabase Auth** | JWT, RLS (Row Level Security) |
| Storage | **Supabase Storage** | Foto produk, bukti penerimaan |
| Realtime | **Supabase Realtime** | Update stok live |
| RLS | **PostgreSQL RLS Policies** | Security per-role |

### Deployment
| Layer | Teknologi |
|---|---|
| Hosting | **Vercel** (Free tier → Pro) |
| Database | **Supabase** (Cloud) |
| CDN | Vercel Edge Network |

---

## 3. 📐 System Architecture

```
┌─────────────────────────────────────────────┐
│              Next.js 14 App                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │  Pages   │  │  API     │  │  Hooks   │  │
│  │ /app/*   │  │ Routes   │  │ /hooks/* │  │
│  └──────────┘  └──────────┘  └──────────┘  │
└──────────────────────┬──────────────────────┘
                       │ Supabase Client SDK
┌──────────────────────▼──────────────────────┐
│              Supabase Platform               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │PostgreSQL│  │   Auth   │  │ Storage  │  │
│  │  + RLS   │  │  JWT     │  │  Files   │  │
│  └──────────┘  └──────────┘  └──────────┘  │
└─────────────────────────────────────────────┘
```

---

## 4. 🗺️ Module & Feature Requirements

### 4.1 Authentication & Authorization
- Login dengan email/password via Supabase Auth
- Role-based access control (RBAC)
- Session management & auto-refresh token
- Audit log untuk setiap aksi penting

### 4.2 Dashboard
- Total penjualan hari ini / minggu / bulan
- Grafik penjualan trend
- Produk stok rendah (alert)
- Produk akan expired (FEFO warning)
- 5 transaksi terbaru
- Top 5 produk terlaris
- Quick action buttons

### 4.3 Manajemen Produk
**Single Input:**
- Kode produk (auto-generate atau manual)
- Nama produk
- Deskripsi
- Kategori (multi-level)
- Supplier (bisa multiple supplier per produk)
- Harga beli & harga jual (per satuan)
- Stok awal & minimal stok
- Upload gambar (drag & drop, max 5 foto)
- Status aktif/non-aktif

**Unit / Satuan (per produk, bisa multiple):**
- Nama satuan (Pcs, Kg, Liter, Botol, Karton, dll)
- Faktor konversi ke satuan dasar
- Harga beli per satuan
- Harga jual per satuan
- CRUD unit per produk

**Batch Input:**
- Form tabel multi-row input produk sekaligus
- Validasi per-row

**Import Excel:**
- Template download
- Drag & drop file Excel
- Preview sebelum import
- Error report jika ada baris gagal

### 4.4 Manajemen Pelanggan
- NIK (sesuai format gambar)
- Nama lengkap
- Alamat, Desa, Kecamatan, Kabupaten
- No. HP
- Email (opsional)
- Batas kredit
- Saldo hutang
- Import Excel drag & drop
- Riwayat pembelian per pelanggan

### 4.5 Manajemen Supplier
- Kode supplier
- Nama perusahaan/toko
- Nama PIC
- Alamat
- No. HP / Telepon
- Email
- Daftar produk yang disupply

### 4.6 Manajemen Kategori
- Nama kategori
- Deskripsi
- Icon/warna (untuk tampilan)
- CRUD kategori

### 4.7 Transaksi Penjualan (POS)
**Header Transaksi:**
- No. Invoice (auto: TTM-YYYYMMDD-XXXX)
- Tanggal & waktu
- Pilih pelanggan (searchable dropdown, bisa tanpa pelanggan = umum)
- Kasir (dari user login)

**Keranjang Belanja:**
- Pencarian produk (by nama/kode/barcode)
- List produk dengan filter kategori
- Klik produk → masuk keranjang
- Edit qty, hapus item di keranjang
- Diskon per-item & diskon total
- Sub-total, total, pajak (opsional)

**Riwayat Pembelian Pelanggan:**
- Panel riwayat transaksi pelanggan terpilih
- Klik transaksi lama → tampilkan detail item
- Tombol "Tambah ke Keranjang" untuk item lama

**Pembayaran:**
- Tunai: input nominal, hitung kembalian, tombol "Uang Pas"
- Transfer: pilih bank, input no. referensi, upload bukti
- Kredit: otomatis tambah ke hutang pelanggan, input DP (opsional)
- Split payment (kombinasi metode)

**Draft Transaksi:**
- Simpan sebagai draft (multi-draft support)
- Resume draft
- Hapus draft

**FIFO/FEFO di Penjualan:**
- Sistem otomatis memilih batch stok berdasarkan tanggal masuk (FIFO) atau tanggal expired (FEFO)
- Konfigurasi global: FIFO atau FEFO per kategori produk

### 4.8 Pembelian / Purchase Order (PO)
**Pembuatan PO:**
- Produk diurutkan berdasarkan stok terendah di atas
- Pencarian multi-produk dalam 1 sesi
- Grouping otomatis per supplier
- Per item: nama produk, qty, satuan, harga, subtotal
- Catatan PO
- Penomoran PO: PO-SUPPLIER_CODE-YYYYMMDD-XXXX

**Grouping PO per Supplier:**
- 1 sesi pembelian bisa generate beberapa nomor PO (per supplier)
- Preview sebelum submit

**Catatan Penerimaan Barang (GRN - Goods Receipt Note):**
- Nomor GRN (GRN-YYYYMMDD-XXXX)
- Referensi nomor PO
- Tanggal penerimaan
- Upload bukti penerimaan (foto/dokumen)
- Per item: jumlah dipesan, jumlah diterima (bisa sebagian)
- Tanggal kadaluarsa per batch (opsional, untuk FEFO)
- Catatan penerimaan
- Status: Partial / Complete

### 4.9 Manajemen Stok
**FIFO/FEFO Engine:**
- Setiap penerimaan barang = 1 batch baru
- Batch menyimpan: tanggal masuk, tanggal expired, qty, harga beli
- Penjualan mengambil dari batch tertua (FIFO) atau terdekat expired (FEFO)

**Laporan Pergerakan Stok:**
- Filter: produk, kategori, tanggal range, tipe (masuk/keluar/adjustment)
- Kolom: tanggal, no. referensi, tipe, qty masuk, qty keluar, saldo
- Export Excel/PDF

**Stok Opname:**
- Input stok aktual
- Generate selisih
- Submit adjustment

### 4.10 Laporan
1. **Laporan Penjualan** - harian/mingguan/bulanan/custom range
2. **Laporan Pembelian** - per periode, per supplier
3. **Laporan Stok** - stok saat ini, stok minimum alert
4. **Laporan Pergerakan Stok** - FIFO/FEFO trace
5. **Laporan Piutang** - pelanggan kredit, aging report
6. **Laporan Produk Terlaris** - ranking penjualan
7. **Laporan Laba Rugi** (HPP vs harga jual)
8. **Laporan Kadaluarsa** - produk will-expire warning
9. **Laporan Supplier** - pembelian per supplier

Semua laporan: filter, export Excel, export PDF, print.

### 4.11 Manajemen Pengguna
- CRUD user
- Assign role per user
- Reset password
- Status aktif/non-aktif

### 4.12 Manajemen Hak Akses
- Roles: Admin, Manager, Kasir, Gudang, Akuntan
- Permission granular per modul: View, Create, Edit, Delete
- Custom role builder

### 4.13 Pengaturan Aplikasi
- Informasi toko (nama, alamat, logo, no. HP)
- Format nomor invoice
- Pajak default (PPN %)
- Metode FIFO atau FEFO (global & per kategori)
- Notifikasi stok minimum
- Notifikasi produk akan expired (X hari sebelum)
- Timezone & format tanggal
- Printer setting (thermal receipt)

---

## 5. 🎨 UI/UX Design Principles

### Design System
- **Color Palette:** Hijau pertanian sebagai primary (#16a34a), neutral grays, accent amber
- **Typography:** Inter untuk UI, system fonts
- **Spacing:** 4px grid system
- **Border Radius:** Konsisten 8px rounded
- **Elevation:** Subtle shadows, tidak berlebihan

### WCAG 2.1 AA Compliance
- Color contrast ratio minimum 4.5:1 untuk text normal
- Focus indicators visible untuk keyboard navigation
- ARIA labels pada semua interactive elements
- Screen reader friendly markup
- Form error messages terhubung via aria-describedby
- Loading states dengan aria-live regions
- Skip navigation links
- Semua images punya alt text

### Responsive Breakpoints
- Mobile: 375px+ (POS cashier view)
- Tablet: 768px+ 
- Desktop: 1280px+ (management views)

### Key UX Patterns
- **Optimistic UI:** Update tampilan sebelum konfirmasi server
- **Skeleton Loading:** Placeholder saat data loading
- **Error Boundaries:** Graceful error handling
- **Confirmation Dialogs:** Untuk aksi destruktif
- **Toast Notifications:** Feedback setiap aksi
- **Keyboard Shortcuts:** Shortcut untuk cashier workflow

---

## 6. 🗄️ Database Design Overview

### Core Tables
```
users → user_roles → roles → role_permissions → permissions
categories
suppliers → supplier_products
products → product_units → product_batches (FIFO/FEFO)
customers
sales_transactions → sales_transaction_items → product_batches
purchase_orders → purchase_order_items
goods_receipt_notes → grn_items → product_batches (create new)
stock_movements (audit trail)
sale_drafts
settings
```

### FIFO/FEFO Mechanism
```
product_batches:
  - id, product_id, unit_id
  - batch_number, received_date (FIFO sort key)
  - expire_date (FEFO sort key)
  - purchase_price, initial_qty, remaining_qty
  - grn_id (reference)
  - status: active/exhausted

Saat penjualan:
  SELECT * FROM product_batches
  WHERE product_id = ? AND remaining_qty > 0
  ORDER BY 
    CASE WHEN method = 'FEFO' THEN expire_date
    ELSE received_date END ASC
  LIMIT needed_qty
```

---

## 7. 🔒 Security Requirements

- Row Level Security (RLS) di semua tabel Supabase
- JWT validation di setiap request
- Input sanitization & validation (Zod schemas)
- SQL injection prevention (parameterized queries via Supabase client)
- File upload validation (type, size, malware check)
- Audit log untuk create/update/delete critical data
- Environment variables untuk semua secrets
- HTTPS only (enforced by Vercel)

---

## 8. ⚡ Performance Requirements

- First Contentful Paint < 1.5s
- Time to Interactive < 3s
- Search produk debounce 300ms
- Virtual scrolling untuk list produk > 100 item
- Image optimization via Next.js Image component
- Database index pada: product name, customer name, transaction date, batch dates

---

## 9. 📋 Non-Functional Requirements

- Offline capability: Draft transaksi bisa disimpan lokal (localStorage fallback)
- Multi-tab support: Realtime sync via Supabase
- Browser support: Chrome 90+, Firefox 90+, Safari 14+, Edge 90+
- Data backup: Supabase automated backups
- Audit trail: Setiap perubahan data kritis dilog

---

## 10. 🔄 FIFO vs FEFO Strategy

| Aspek | FIFO | FEFO |
|---|---|---|
| Sort Key | received_date ASC | expire_date ASC |
| Cocok untuk | Produk non-perishable | Pupuk, obat-obatan, benih |
| Rekomendasi | Alat/peralatan | Semua produk kimia & benih |
| Setting | Per kategori produk | Per kategori produk |

**Rekomendasi untuk Toko Tani Makmur:**
- Kategori Pupuk → **FEFO** (ada tanggal kadaluarsa)
- Kategori Obat-obatan → **FEFO** (regulasi, safety)
- Kategori Benih → **FEFO** (viabilitas menurun)
- Kategori Alat/Peralatan → **FIFO** (tidak ada expired)

---

## 11. 📅 Development Milestones

| Sprint | Durasi | Scope |
|---|---|---|
| Sprint 0 | 3 hari | Setup project, Supabase schema, auth |
| Sprint 1 | 1 minggu | Produk, Kategori, Supplier, Unit |
| Sprint 2 | 1 minggu | Pelanggan, User, Role, Hak Akses |
| Sprint 3 | 1.5 minggu | POS Transaksi Penjualan + FIFO/FEFO |
| Sprint 4 | 1 minggu | Pembelian PO + GRN |
| Sprint 5 | 1 minggu | Laporan & Dashboard |
| Sprint 6 | 3 hari | Pengaturan, Polish, Testing |
| Sprint 7 | 2 hari | Deployment, UAT |

**Total Estimasi: ~7 minggu**
