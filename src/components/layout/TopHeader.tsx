"use client";

import * as React from "react";
import {
  Bell,
  Search,
  User,
  LogOut,
  Settings,
  Loader2,
  ChevronDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DashboardBreadcrumb } from "./DashboardBreadcrumb";

function getInitials(fullName?: string | null): string {
  if (!fullName) return "??";
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function getRoleBadgeLabel(roles?: string[]): string | null {
  if (!roles || roles.length === 0) return null;
  const roleLabels: Record<string, string> = {
    admin: "Admin",
    manager: "Manager",
    kasir: "Kasir",
    gudang: "Gudang",
    akuntan: "Akuntan",
  };
  const primaryRole = roles[0];
  return roleLabels[primaryRole] ?? primaryRole;
}

function getRoleBadgeVariant(
  role?: string,
): "default" | "secondary" | "outline" | "destructive" {
  switch (role) {
    case "admin":
      return "default";
    case "manager":
      return "secondary";
    default:
      return "outline";
  }
}

export function TopHeader() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, isLoading } = useAuthStore();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error("Gagal keluar: " + error.message);
      } else {
        toast.success("Berhasil keluar. Sampai jumpa!");
        router.push("/login");
        router.refresh();
      }
    } catch {
      toast.error("Terjadi kesalahan saat keluar.");
    } finally {
      setSigningOut(false);
    }
  };

  const initials = getInitials(profile?.full_name);
  const roleLabel = getRoleBadgeLabel(profile?.roles);
  const roleBadgeVariant = getRoleBadgeVariant(profile?.roles?.[0]);
  const displayName =
    profile?.full_name ?? (isLoading ? "Memuat..." : "Pengguna");
  const displayEmail = profile?.email ?? "";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md">
      {/* Left: sidebar trigger + breadcrumb + search */}
      <div className="flex items-center gap-3 min-w-0">
        <SidebarTrigger className="shrink-0" />
        <div className="hidden sm:block h-5 w-px bg-border shrink-0" />
        <DashboardBreadcrumb />
        <div className="relative hidden lg:flex items-center ml-2">
          <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Cari fitur atau data..."
            className="h-9 w-64 rounded-xl bg-muted/50 pl-9 pr-4 text-sm
              focus:outline-none focus:ring-2 focus:ring-primary/20
              border border-transparent focus:border-primary/30
              transition-all duration-200"
            aria-label="Global search"
          />
        </div>
      </div>

      {/* Right: notification + user menu */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Notification bell */}
        <Button
          variant="ghost"
          size="icon"
          className="relative group"
          aria-label="Notifikasi"
        >
          <Bell className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
          {/* Animated badge */}
          <span
            className="absolute top-2 right-2 flex h-2 w-2"
            aria-hidden="true"
          >
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
        </Button>

        <div className="h-5 w-px bg-border mx-1" />

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex items-center gap-2 h-10 pl-2 pr-3 rounded-xl
                hover:bg-muted transition-colors group"
              disabled={signingOut}
              aria-label="Menu pengguna"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : (
                <>
                  <Avatar className="h-7 w-7">
                    <AvatarImage
                      src={profile?.avatar_url ?? ""}
                      alt={displayName}
                    />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:block text-sm font-medium leading-none max-w-[120px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown className="hidden md:block h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-60 mt-2 rounded-xl shadow-lg"
            align="end"
            sideOffset={4}
          >
            {/* User info header */}
            <DropdownMenuLabel className="font-normal px-3 py-2.5">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage
                    src={profile?.avatar_url ?? ""}
                    alt={displayName}
                  />
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="text-sm font-semibold leading-none truncate">
                    {displayName}
                  </p>
                  {displayEmail && (
                    <p className="text-xs text-muted-foreground truncate">
                      {displayEmail}
                    </p>
                  )}
                  {roleLabel && (
                    <Badge
                      variant={roleBadgeVariant}
                      className="mt-1 h-4 px-1.5 text-[10px] w-fit"
                    >
                      {roleLabel}
                    </Badge>
                  )}
                </div>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <div className="px-1 py-1">
              <DropdownMenuItem
                className="gap-2 cursor-pointer rounded-lg focus:bg-primary/5 focus:text-primary"
                onClick={() => router.push("/profile")}
              >
                <User className="h-4 w-4 shrink-0" />
                <span>Profil Saya</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="gap-2 cursor-pointer rounded-lg focus:bg-primary/5 focus:text-primary"
                onClick={() => router.push("/settings")}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>Pengaturan</span>
              </DropdownMenuItem>
            </div>

            <DropdownMenuSeparator />

            <div className="px-1 py-1">
              <DropdownMenuItem
                onClick={handleLogout}
                disabled={signingOut}
                className="gap-2 cursor-pointer rounded-lg
                  text-destructive focus:bg-destructive/5 focus:text-destructive
                  disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                ) : (
                  <LogOut className="h-4 w-4 shrink-0" />
                )}
                <span>{signingOut ? "Keluar..." : "Keluar"}</span>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
