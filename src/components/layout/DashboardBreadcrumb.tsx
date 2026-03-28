'use client'

import * as React from 'react'
import { ChevronRight, Home } from 'lucide-react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const routeMap: Record<string, string> = {
  dashboard: 'Dashboard',
  products: 'Produk',
  categories: 'Kategori',
  units: 'Unit Satuan',
  suppliers: 'Supplier',
  sales: 'Penjualan',
  purchases: 'Pembelian',
  orders: 'Pesanan (PO)',
  receipts: 'Penerimaan (GRN)',
  customers: 'Pelanggan',
  users: 'Pengguna',
  roles: 'Hak Akses',
  reports: 'Laporan',
  settings: 'Pengaturan',
  pos: 'POS (Kasir)',
}

export function DashboardBreadcrumb() {
  const pathname = usePathname()
  const paths = pathname.split('/').filter(Boolean)

  if (paths.length === 0) return null

  return (
    <Breadcrumb className="hidden md:flex">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/dashboard" className="flex items-center gap-1" aria-label="Beranda">
              <Home className="h-3 w-3" />
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        
        {paths.map((path, index) => {
          const isLast = index === paths.length - 1
          const href = `/${paths.slice(0, index + 1).join('/')}`
          const label = routeMap[path] || path.charAt(0).toUpperCase() + path.slice(1)

          return (
            <React.Fragment key={path}>
              <BreadcrumbSeparator>
                <ChevronRight className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={href}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
