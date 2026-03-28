# 🌿 Toko Tani Makmur — POS System

> Point of Sale modern untuk toko pertanian: pupuk, obat-obatan, benih, dan peralatan berkebun.  
> Built with **Next.js 16** + **Supabase** + **Tailwind CSS**

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm atau pnpm
- Akun Supabase (gratis di supabase.com)

### 1. Clone & Install

```bash
# Buat project Next.js
npx create-next-app@latest toko-tani-makmur-pos --typescript --tailwind --app --src-dir

cd toko-tani-makmur-pos

# Install semua dependencies
npm install @supabase/supabase-js @supabase/ssr zustand react-hook-form @hookform/resolvers zod @tanstack/react-table @tanstack/react-virtual recharts xlsx @react-pdf/renderer react-dropzone date-fns lucide-react sonner class-variance-authority clsx tailwind-merge cmdk react-day-picker

npm install @radix-ui/react-dialog @radix-ui/react-select @radix-ui/react-tabs @radix-ui/react-dropdown-menu @radix-ui/react-popover @radix-ui/react-checkbox @radix-ui/react-radio-group @radix-ui/react-switch @radix-ui/react-tooltip @radix-ui/react-avatar @radix-ui/react-accordion @radix-ui/react-separator @radix-ui/react-scroll-area @radix-ui/react-progress @radix-ui/react-label @radix-ui/react-slot

# Setup shadcn/ui
npx shadcn@latest init
# Pilih: style=default, base-color=green, CSS variables=yes

# Tambah shadcn components yang dibutuhkan
npx shadcn@latest add button input select dialog table form card badge tabs drawer skeleton dropdown-menu command popover calendar toast sheet separator alert progress switch checkbox radio-group textarea tooltip avatar label scroll-area
```

### 2. Setup Supabase

1. Buat project baru di [supabase.com](https://supabase.com)
2. Pergi ke **SQL Editor** → New Query
3. Copy-paste isi file `DATABASE_SCHEMA.sql` → Run
4. Jalankan seluruh migration di `supabase/migrations/` setelah schema dasar untuk memastikan RPC atomic ikut terpasang
5. Buat Storage buckets di **Storage** tab:
   - `product-images` (Public)
   - `grn-proofs` (Private)
   - `receipts` (Private)
   - `imports` (Private)
   - `store-assets` (Public)
6. Copy project URL dan anon key dari **Settings > API**

### 3. Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
NEXT_PUBLIC_APP_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
```

### 4. Run Development

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

### 5. Deploy ke Vercel

```bash
npm install -g vercel
vercel --prod
```

Set environment variables yang sama di Vercel Dashboard.

---

## 📚 Dokumentasi

| File | Deskripsi |
|---|---|
| `PRD.md` | Product Requirements Document lengkap |
| `DATABASE_SCHEMA.sql` | Schema database Supabase |
| `TASKS.md` | Sprint & task breakdown |
| `.env.example` | Template environment variables |
| `docs/DEPLOYMENT_CHECKLIST.md` | Checklist deploy, env, bucket, smoke test |
| `docs/RLS_AUDIT.md` | Hasil audit RLS schema saat ini |
| `docs/UAT_CHECKLIST.md` | Checklist UAT dan strategi seed demo |
| `docs/LIGHTHOUSE_AUDIT.md` | Cara menjalankan audit Lighthouse |
| `docs/USER_MANUAL.md` | Manual operator versi markdown |
| `docs/USER_MANUAL.pdf` | Manual operator siap dibagikan |
| `TRAE_PROMPTS.md` | Prompt-prompt untuk TRAE.AI |
| `PROJECT_STRUCTURE.md` | Struktur folder & dependencies |
| `.trae.json` | Konfigurasi tasks untuk TRAE.AI |

---

---

## Deployment Readiness

- Jalankan `npm run lint` dan `npm run build` sebelum deploy.
- Jalankan `npm run analyze` untuk bundle analyzer.
- Jalankan `npm run audit:lighthouse` lalu review `docs/lighthouse/SUMMARY.md`.
- Pastikan bucket Supabase `receipts` tersedia untuk bukti transfer POS.
- Jika memakai database baru, jalankan `DATABASE_SCHEMA.sql` lalu migration atomic agar RPC tersedia.
- RPC penting: `create_purchase_order_atomic`, `update_purchase_order_draft_atomic`, `create_grn_atomic`, `create_sale_atomic`.
- Gunakan `docs/DEPLOYMENT_CHECKLIST.md` sebagai urutan deploy dan smoke test.

---

## 🗺️ Cara Menggunakan TRAE.AI

1. Buka TRAE.AI IDE
2. Buat project baru atau buka folder project ini
3. Copy `.trae.json` ke root project
4. Gunakan prompt dari `TRAE_PROMPTS.md` secara berurutan:
   - Mulai dari **PROMPT 1: SETUP PROJECT**
   - Lanjut ke **PROMPT 2, 3, 4...**
   - Setiap prompt menghasilkan satu modul fitur lengkap
5. Gunakan **PROMPT KHUSUS: FIFO/FEFO ENGINE** saat membangun modul POS dan Pembelian

### Tips TRAE.AI
- Berikan konteks file yang sudah ada saat meminta fitur baru
- Selalu review dan test kode yang dihasilkan
- Minta TRAE.AI untuk explain jika ada bagian yang tidak jelas
- Gunakan iterasi: minta fitur dasar dulu, lalu minta enhancement

---

## 🏗️ Arsitektur

```
Browser (Next.js 16)
    │
    ├── Server Components → Supabase Server Client (SSR)
    │                           │
    └── Client Components → Supabase Browser Client
                                │
                         Supabase Platform
                         ┌──────┬──────┬──────┐
                         │  DB  │ Auth │ Storage│
                         │ RLS  │ JWT  │ Files │
                         └──────┴──────┴──────┘
```

---

## 🔑 Fitur Utama

| Modul | Fitur |
|---|---|
| **POS** | Kasir, keranjang, riwayat pelanggan, multi-payment, draft |
| **FIFO/FEFO** | Manajemen batch stok, alokasi otomatis saat penjualan |
| **Produk** | Single/batch/import Excel, multi-satuan, multi-supplier |
| **Pembelian** | PO multi-supplier, GRN partial, upload bukti |
| **Pelanggan** | Import Excel (format NIK, Desa, Kecamatan, Kabupaten) |
| **Laporan** | 7+ jenis laporan, export Excel & PDF |
| **Hak Akses** | RBAC granular per modul & aksi |

---

## 📋 Default Roles

| Role | Akses |
|---|---|
| **Admin** | Full access semua modul |
| **Manager** | Semua kecuali user management |
| **Kasir** | POS, lihat produk & pelanggan |
| **Gudang** | Pembelian, stok, produk |
| **Akuntan** | Semua laporan, lihat transaksi |

---

## 🎨 Design System

- **Primary:** Hijau `#16a34a` (farming theme)
- **Font:** Inter
- **Components:** shadcn/ui
- **Icons:** Lucide React
- **Charts:** Recharts
- **Accessibility:** WCAG 2.1 AA

---

## 📞 Support

Untuk pertanyaan atau issues, gunakan file `TRAE_PROMPTS.md` untuk mendapatkan bantuan dari TRAE.AI dengan konteks yang tepat.
