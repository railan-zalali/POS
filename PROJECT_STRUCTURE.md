# 📁 PROJECT STRUCTURE — Toko Tani Makmur POS

## Directory Tree

```
toko-tani-makmur-pos/
├── .env.local                    ← Supabase keys (NEVER commit)
├── .env.example                  ← Template env
├── .gitignore
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
│
├── public/
│   ├── favicon.ico
│   ├── logo.png
│   └── icons/
│
└── src/
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx            ← Root layout
    │   │
    │   ├── (auth)/               ← Auth group (no sidebar)
    │   │   ├── layout.tsx
    │   │   └── login/
    │   │       └── page.tsx
    │   │
    │   ├── (dashboard)/          ← Protected routes
    │   │   ├── layout.tsx        ← Sidebar + TopNav wrapper
    │   │   │
    │   │   ├── page.tsx          ← Dashboard
    │   │   │
    │   │   ├── pos/
    │   │   │   └── page.tsx      ← POS Cashier
    │   │   │
    │   │   ├── sales/
    │   │   │   ├── page.tsx      ← Riwayat Penjualan
    │   │   │   └── [id]/
    │   │   │       └── page.tsx  ← Detail Transaksi
    │   │   │
    │   │   ├── purchases/
    │   │   │   ├── orders/
    │   │   │   │   ├── page.tsx  ← List PO
    │   │   │   │   ├── new/
    │   │   │   │   │   └── page.tsx
    │   │   │   │   └── [id]/
    │   │   │   │       └── page.tsx
    │   │   │   └── receipts/
    │   │   │       ├── page.tsx  ← List GRN
    │   │   │       ├── new/
    │   │   │       │   └── page.tsx
    │   │   │       └── [id]/
    │   │   │           └── page.tsx
    │   │   │
    │   │   ├── products/
    │   │   │   ├── page.tsx      ← List Produk
    │   │   │   ├── new/
    │   │   │   │   └── page.tsx  ← Form Single
    │   │   │   ├── batch/
    │   │   │   │   └── page.tsx  ← Input Batch
    │   │   │   ├── import/
    │   │   │   │   └── page.tsx  ← Import Excel
    │   │   │   └── [id]/
    │   │   │       ├── page.tsx  ← Detail Produk
    │   │   │       └── edit/
    │   │   │           └── page.tsx
    │   │   │
    │   │   ├── customers/
    │   │   │   ├── page.tsx
    │   │   │   └── [id]/
    │   │   │       └── page.tsx
    │   │   │
    │   │   ├── suppliers/
    │   │   │   ├── page.tsx
    │   │   │   └── [id]/
    │   │   │       └── page.tsx
    │   │   │
    │   │   ├── categories/
    │   │   │   └── page.tsx
    │   │   │
    │   │   ├── units/
    │   │   │   └── page.tsx
    │   │   │
    │   │   ├── stock/
    │   │   │   ├── movements/
    │   │   │   │   └── page.tsx  ← Pergerakan Stok
    │   │   │   └── opname/
    │   │   │       ├── page.tsx  ← List Opname
    │   │   │       └── new/
    │   │   │           └── page.tsx
    │   │   │
    │   │   ├── reports/
    │   │   │   ├── sales/page.tsx
    │   │   │   ├── purchases/page.tsx
    │   │   │   ├── stock/page.tsx
    │   │   │   ├── profit/page.tsx
    │   │   │   ├── receivables/page.tsx
    │   │   │   ├── expiry/page.tsx
    │   │   │   └── bestsellers/page.tsx
    │   │   │
    │   │   ├── users/
    │   │   │   └── page.tsx
    │   │   │
    │   │   ├── roles/
    │   │   │   └── page.tsx
    │   │   │
    │   │   └── settings/
    │   │       └── page.tsx
    │   │
    │   └── api/                  ← Next.js API Routes (jika perlu)
    │       └── reports/
    │           └── export/
    │               └── route.ts
    │
    ├── components/
    │   │
    │   ├── ui/                   ← shadcn/ui (auto-generated)
    │   │
    │   ├── layout/
    │   │   ├── Sidebar.tsx
    │   │   ├── SidebarItem.tsx
    │   │   ├── TopNav.tsx
    │   │   ├── Breadcrumb.tsx
    │   │   └── UserDropdown.tsx
    │   │
    │   ├── pos/
    │   │   ├── ProductGrid.tsx
    │   │   ├── ProductCard.tsx
    │   │   ├── Cart.tsx
    │   │   ├── CartItem.tsx
    │   │   ├── CustomerPanel.tsx
    │   │   ├── CustomerHistoryPanel.tsx
    │   │   ├── PaymentPanel.tsx
    │   │   ├── PaymentCash.tsx
    │   │   ├── PaymentTransfer.tsx
    │   │   ├── PaymentCredit.tsx
    │   │   ├── PaymentSplit.tsx
    │   │   ├── ReceiptPreview.tsx
    │   │   └── DraftDrawer.tsx
    │   │
    │   ├── products/
    │   │   ├── ProductForm.tsx   ← Tabbed form
    │   │   ├── UnitManager.tsx   ← Multi-unit per produk
    │   │   ├── SupplierAssign.tsx
    │   │   ├── ImageUploadProduct.tsx
    │   │   ├── BatchInputTable.tsx
    │   │   └── ProductImportWizard.tsx
    │   │
    │   ├── purchases/
    │   │   ├── POForm.tsx
    │   │   ├── ProductSelector.tsx ← Modal low-stock sorted
    │   │   ├── POItemsTable.tsx
    │   │   ├── POGroupingPreview.tsx
    │   │   ├── GRNForm.tsx
    │   │   └── GRNItemsTable.tsx
    │   │
    │   ├── reports/
    │   │   ├── ReportFilters.tsx
    │   │   ├── DateRangeFilter.tsx
    │   │   ├── ExportButton.tsx
    │   │   ├── KPICard.tsx
    │   │   ├── SalesChart.tsx
    │   │   ├── CategoryPieChart.tsx
    │   │   └── StockAlertPanel.tsx
    │   │
    │   └── shared/
    │       ├── DataTable.tsx       ← TanStack Table wrapper
    │       ├── CurrencyInput.tsx
    │       ├── ImageUpload.tsx     ← Generic drag&drop upload
    │       ├── ExcelImport.tsx     ← Reusable import wizard
    │       ├── ConfirmDialog.tsx
    │       ├── StatusBadge.tsx
    │       ├── DateRangePicker.tsx
    │       ├── EmptyState.tsx
    │       ├── PageHeader.tsx      ← Title + breadcrumb + actions
    │       ├── FilterBar.tsx
    │       ├── LoadingSkeleton.tsx
    │       └── PermissionGate.tsx  ← Show/hide by permission
    │
    ├── hooks/
    │   ├── useAuth.ts
    │   ├── usePermissions.ts
    │   ├── useProducts.ts
    │   ├── useCategories.ts
    │   ├── useUnits.ts
    │   ├── useSuppliers.ts
    │   ├── useCustomers.ts
    │   ├── useCart.ts
    │   ├── useSales.ts
    │   ├── usePurchases.ts
    │   ├── useGRN.ts
    │   ├── useFifoFefo.ts
    │   ├── useStockMovements.ts
    │   ├── useReports.ts
    │   ├── useSettings.ts
    │   ├── useUsers.ts
    │   └── useRoles.ts
    │
    ├── lib/
    │   ├── supabase/
    │   │   ├── client.ts         ← Browser Supabase client
    │   │   ├── server.ts         ← Server Supabase client (SSR)
    │   │   └── middleware.ts     ← Session refresh
    │   │
    │   ├── inventory/
    │   │   ├── fifoFefo.ts       ← FIFO/FEFO allocation engine
    │   │   └── stockMovement.ts  ← Stock movement logging
    │   │
    │   ├── pdf/
    │   │   ├── InvoiceTemplate.tsx
    │   │   ├── POTemplate.tsx
    │   │   ├── GRNTemplate.tsx
    │   │   └── ReportTemplate.tsx
    │   │
    │   ├── excel/
    │   │   ├── productTemplate.ts
    │   │   ├── customerTemplate.ts
    │   │   └── reportExport.ts
    │   │
    │   └── utils/
    │       ├── currency.ts
    │       ├── date.ts
    │       ├── invoice.ts
    │       ├── validation.ts
    │       └── cn.ts             ← clsx + tailwind-merge
    │
    ├── stores/
    │   ├── authStore.ts
    │   ├── cartStore.ts
    │   └── uiStore.ts
    │
    ├── types/
    │   ├── database.ts           ← Generated from Supabase
    │   └── app.ts                ← App-specific types
    │
    └── middleware.ts             ← Next.js middleware (auth)
```

---

## package.json Dependencies

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "typescript": "^5.4.0",

    "@supabase/supabase-js": "^2.43.0",
    "@supabase/ssr": "^0.3.0",

    "zustand": "^4.5.0",
    "react-hook-form": "^7.51.0",
    "@hookform/resolvers": "^3.4.0",
    "zod": "^3.23.0",

    "@tanstack/react-table": "^8.16.0",
    "@tanstack/react-virtual": "^3.2.0",

    "recharts": "^2.12.0",

    "xlsx": "^0.18.5",
    "@react-pdf/renderer": "^3.4.0",

    "react-dropzone": "^14.2.0",
    "date-fns": "^3.6.0",
    "lucide-react": "^0.378.0",
    "sonner": "^1.4.0",

    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0",

    "cmdk": "^1.0.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-popover": "^1.0.7",
    "@radix-ui/react-checkbox": "^1.0.4",
    "@radix-ui/react-radio-group": "^1.1.3",
    "@radix-ui/react-switch": "^1.0.3",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@radix-ui/react-avatar": "^1.0.4",
    "@radix-ui/react-accordion": "^1.1.2",
    "@radix-ui/react-separator": "^1.0.3",
    "@radix-ui/react-scroll-area": "^1.0.5",
    "@radix-ui/react-progress": "^1.0.3",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-slot": "^1.0.2",

    "react-day-picker": "^8.10.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "eslint": "^8",
    "eslint-config-next": "14.2.0",
    "postcss": "^8",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.0.0"
  }
}
```

---

## .env.local Template

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME="Toko Tani Makmur"
```

---

## Tailwind Config Key Customizations

```typescript
// tailwind.config.ts
const config = {
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',  // ← main primary
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        // Status colors
        danger: '#dc2626',
        warning: '#f59e0b',
        info: '#3b82f6',
        success: '#16a34a',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
}
```

---

## Supabase Storage Buckets

| Bucket | Access | Tujuan |
|---|---|---|
| `product-images` | Public | Foto produk |
| `grn-proofs` | Private (auth) | Bukti penerimaan barang |
| `receipts` | Private (auth) | PDF struk/invoice |
| `imports` | Private (auth) | File Excel import (temp) |
| `store-assets` | Public | Logo toko, asset umum |

---

## WCAG 2.1 AA Compliance Checklist

### Perseptual
- [x] Color contrast ≥ 4.5:1 (normal text), ≥ 3:1 (large/bold)
- [x] Tidak hanya bergantung warna untuk informasi (gunakan ikon + warna)
- [x] Text dapat di-zoom 200% tanpa kehilangan konten
- [x] Alt text semua gambar informatif

### Operable
- [x] Semua fungsi bisa dilakukan keyboard
- [x] Focus order logis dan visible
- [x] Skip navigation link
- [x] Tidak ada time limits (atau bisa diperpanjang)
- [x] Tidak ada konten berkedip > 3x/detik

### Understandable
- [x] Bahasa halaman diset (lang="id")
- [x] Label semua input fields
- [x] Error message spesifik dan instruksi cara perbaikan
- [x] Consistent navigation

### Robust
- [x] Valid HTML semantik
- [x] ARIA roles/labels di custom components
- [x] Kompatibel dengan screen readers (NVDA, VoiceOver)
