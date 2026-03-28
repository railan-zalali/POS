"use client";

import * as React from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Database,
  ClipboardList,
  BarChart3,
  Settings,
  Users,
  ChevronRight,
  Leaf,
  Package,
  Tags,
  Ruler,
  Truck,
  Receipt,
  ShoppingCartIcon,
  Boxes,
  ClipboardCheck,
  UserSquare,
  Shield,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarGroup,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

// ─── Types ────────────────────────────────────────────────────────────────────

interface MenuItem {
  title: string;
  url?: string;
  icon: React.ComponentType<{ className?: string }>;
  items?: SubMenuItem[];
  permission?: { module: string; action: string };
}

interface SubMenuItem {
  title: string;
  url: string;
  icon?: React.ComponentType<{ className?: string }>;
  permission?: { module: string; action: string };
}

// ─── Menu Config ──────────────────────────────────────────────────────────────

const menuItems: MenuItem[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
    permission: { module: "dashboard", action: "view" },
  },
  {
    title: "POS (Kasir)",
    url: "/pos",
    icon: ShoppingCart,
    permission: { module: "sales", action: "create" },
  },
  {
    title: "Master Data",
    icon: Database,
    items: [
      {
        title: "Produk",
        url: "/products",
        icon: Package,
        permission: { module: "products", action: "view" },
      },
      {
        title: "Kategori",
        url: "/categories",
        icon: Tags,
        permission: { module: "categories", action: "view" },
      },
      {
        title: "Unit Satuan",
        url: "/units",
        icon: Ruler,
        permission: { module: "products", action: "view" },
      },
      {
        title: "Supplier",
        url: "/suppliers",
        icon: Truck,
        permission: { module: "suppliers", action: "view" },
      },
    ],
  },
  {
    title: "Transaksi",
    icon: ClipboardList,
    items: [
      {
        title: "Penjualan",
        url: "/sales",
        icon: Receipt,
        permission: { module: "sales", action: "view" },
      },
      {
        title: "Pembelian (PO)",
        url: "/purchases/orders",
        icon: ShoppingCartIcon,
        permission: { module: "purchases", action: "view" },
      },
      {
        title: "Penerimaan (GRN)",
        url: "/purchases/receipts",
        icon: ClipboardCheck,
        permission: { module: "purchases", action: "receive" },
      },
    ],
  },
  {
    title: "Stok & Inventori",
    icon: Boxes,
    items: [
      {
        title: "Pergerakan Stok",
        url: "/stock/movements",
        icon: BarChart3,
        permission: { module: "stock", action: "view" },
      },
      {
        title: "Stok Opname",
        url: "/stock/opname",
        icon: ClipboardCheck,
        permission: { module: "stock", action: "opname" },
      },
    ],
  },
  {
    title: "Manajemen User",
    icon: Users,
    items: [
      {
        title: "Pelanggan",
        url: "/customers",
        icon: UserSquare,
        permission: { module: "customers", action: "view" },
      },
      {
        title: "Pengguna System",
        url: "/users",
        icon: Users,
        permission: { module: "users", action: "view" },
      },
      {
        title: "Hak Akses (Role)",
        url: "/roles",
        icon: Shield,
        permission: { module: "roles", action: "view" },
      },
    ],
  },
  {
    title: "Laporan",
    url: "/reports/sales",
    icon: BarChart3,
    permission: { module: "reports", action: "view" },
  },
  {
    title: "Pengaturan",
    url: "/settings",
    icon: Settings,
    permission: { module: "settings", action: "view" },
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n.charAt(0))
    .join("")
    .toUpperCase();
}

function getRoleLabel(roles: string[]): string {
  const roleMap: Record<string, string> = {
    admin: "Administrator",
    manager: "Manager",
    kasir: "Kasir",
    gudang: "Gudang",
    akuntan: "Akuntan",
    cashier: "Kasir",
    warehouse: "Gudang",
    accountant: "Akuntan",
  };
  const primary = roles[0];
  return primary ? (roleMap[primary] ?? primary) : "Pengguna";
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AppSidebar() {
  const pathname = usePathname();
  const { hasPermission, profile } = useAuthStore();

  // ── Permission filter ────────────────────────────────────────────────────
  function filterItems(items: MenuItem[]): MenuItem[] {
    return items.filter((item) => {
      if (profile?.roles.includes("admin")) return true;
      if (!item.permission) return true;
      return hasPermission(item.permission.module, item.permission.action);
    });
  }

  function filterSubItems(items: SubMenuItem[]): SubMenuItem[] {
    return items.filter((item) => {
      if (profile?.roles.includes("admin")) return true;
      if (!item.permission) return true;
      return hasPermission(item.permission.module, item.permission.action);
    });
  }

  const visibleMenuItems = filterItems(menuItems);

  // ── User info ────────────────────────────────────────────────────────────
  const displayName = profile?.full_name ?? "Loading...";
  const displayEmail = profile?.email ?? "";
  const displayRole = profile ? getRoleLabel(profile.roles) : "";
  const initials = profile ? getInitials(profile.full_name) : "??";
  const avatarUrl = profile?.avatar_url ?? null;

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <SidebarHeader className="h-16 flex items-center px-4 border-b border-sidebar-border">
        <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
            <span className="font-bold text-sm leading-tight text-sidebar-foreground truncate">
              Toko Tani Makmur
            </span>
            <span className="text-[10px] text-muted-foreground">
              POS System v1.0
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* ── Navigation ─────────────────────────────────────────────────────── */}
      <SidebarContent className="py-2">
        <SidebarGroup>
          <SidebarMenu>
            {visibleMenuItems.map((item) => {
              // Check if this item or any sub-item is active
              const isActive = item.url
                ? pathname === item.url || pathname.startsWith(item.url + "/")
                : item.items?.some(
                    (sub) =>
                      pathname === sub.url ||
                      pathname.startsWith(sub.url + "/"),
                  );

              // ── Leaf item (no children) ─────────────────────────────────
              if (!item.items) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={!!isActive}
                      tooltip={item.title}
                    >
                      <Link href={item.url!} aria-current={isActive ? "page" : undefined}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              }

              // ── Collapsible group ───────────────────────────────────────
              const visibleSubItems = filterSubItems(item.items);
              if (visibleSubItems.length === 0) return null;

              return (
                <Collapsible
                  key={item.title}
                  asChild
                  defaultOpen={!!isActive}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={item.title}
                        isActive={!!isActive}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {visibleSubItems.map((subItem) => {
                          const subActive =
                            pathname === subItem.url ||
                            pathname.startsWith(subItem.url + "/");
                          return (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={subActive}
                              >
                                <Link href={subItem.url} aria-current={subActive ? "page" : undefined}>
                                  {subItem.icon && (
                                    <subItem.icon className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                                  )}
                                  <span>{subItem.title}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* ── Footer (User Info) ─────────────────────────────────────────────── */}
      <SidebarFooter className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sidebar-accent/50 transition-colors group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          {/* Avatar */}
          <div className="h-8 w-8 shrink-0 rounded-full bg-primary/15 overflow-hidden ring-2 ring-primary/20">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-xs font-bold text-primary">
                {initials}
              </div>
            )}
          </div>

          {/* Name + role */}
          <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold text-sidebar-foreground truncate leading-tight">
              {displayName}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              {displayRole && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-primary/10 text-primary leading-none">
                  {displayRole}
                </span>
              )}
              {displayEmail && (
                <span className="text-[10px] text-muted-foreground truncate">
                  {displayEmail}
                </span>
              )}
            </div>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
