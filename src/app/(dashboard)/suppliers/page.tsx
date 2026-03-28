"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  MoreHorizontal,
  Eye,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Phone,
  Mail,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  PageHeader,
  DataTable,
  FilterBar,
  ConfirmDialog,
  StatusBadge,
} from "@/components/shared";
import { useSuppliers, type Supplier } from "@/hooks/useSuppliers";

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const supplierFormSchema = z.object({
  name: z.string().min(1, "Nama perusahaan wajib diisi").trim(),
  code: z.string().min(1, "Kode supplier wajib diisi").trim(),
  pic_name: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
  bank_name: z.string().optional().or(z.literal("")),
  bank_account: z.string().trim().optional().or(z.literal("")),
  is_active: z.boolean(),
});

type SupplierFormValues = z.infer<typeof supplierFormSchema>;

const BANK_OPTIONS = [
  "BCA",
  "BRI",
  "BNI",
  "Mandiri",
  "BSI",
  "CIMB Niaga",
  "Danamon",
  "BTN",
  "Permata",
  "Maybank",
];

// ─── SupplierFormSheet ────────────────────────────────────────────────────────

interface SupplierFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  supplier: Supplier | null;
  onSubmit: (data: SupplierFormValues) => Promise<void>;
  isSubmitting: boolean;
  suggestedCode: string;
}

function SupplierFormSheet({
  open,
  onOpenChange,
  mode,
  supplier,
  onSubmit,
  isSubmitting,
  suggestedCode,
}: SupplierFormSheetProps) {
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      code: "",
      pic_name: "",
      phone: "",
      email: "",
      address: "",
      bank_name: "",
      bank_account: "",
      is_active: true,
    },
  });

  // Reset form whenever the sheet opens or the target supplier changes
  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && supplier) {
      form.reset({
        name: supplier.name,
        code: supplier.code,
        pic_name: supplier.pic_name ?? "",
        phone: supplier.phone ?? "",
        email: supplier.email ?? "",
        address: supplier.address ?? "",
        bank_name: supplier.bank_name ?? "",
        bank_account: supplier.bank_account ?? "",
        is_active: supplier.is_active ?? true,
      });
    } else {
      form.reset({
        name: "",
        code: suggestedCode,
        pic_name: "",
        phone: "",
        email: "",
        address: "",
        bank_name: "",
        bank_account: "",
        is_active: true,
      });
    }
  }, [open, mode, supplier, suggestedCode, form]);

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!isSubmitting) onOpenChange(v);
      }}
    >
      <SheetContent
        side="right"
        className="data-[side=right]:sm:max-w-lg gap-0 p-0"
      >
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex h-full flex-col"
          >
            {/* ── Header ──────────────────────────────────────────────────── */}
            <SheetHeader className="shrink-0 border-b px-6 py-5 pr-14">
              <SheetTitle>
                {mode === "create" ? "Tambah Supplier" : "Edit Supplier"}
              </SheetTitle>
              <SheetDescription>
                {mode === "create"
                  ? "Isi form berikut untuk menambah supplier baru."
                  : "Perbarui informasi supplier yang diperlukan."}
              </SheetDescription>
            </SheetHeader>

            {/* ── Scrollable body ─────────────────────────────────────────── */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {/* Nama Perusahaan */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Nama Perusahaan/Toko{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="PT. Tani Subur Makmur" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Kode + PIC */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Kode Supplier{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="SUP-001"
                          className="font-mono"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase())
                          }
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Format: SUP-001
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pic_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama PIC</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Budi Santoso"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Telepon + Email */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No. Telepon/HP</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="08123456789"
                          type="tel"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="supplier@email.com"
                          type="email"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Alamat */}
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Alamat</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Jl. Raya Tani No. 1, Kota..."
                        rows={3}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Bank + No. Rekening */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="bank_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Bank</FormLabel>
                      <Select
                        value={field.value || "NONE"}
                        onValueChange={(v) =>
                          field.onChange(v === "NONE" ? "" : v)
                        }
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih Bank" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="NONE">— Tidak ada —</SelectItem>
                          {BANK_OPTIONS.map((bank) => (
                            <SelectItem key={bank} value={bank}>
                              {bank}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bank_account"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No. Rekening</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="1234567890"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Status Aktif */}
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-xl border border-border bg-muted/20 p-4">
                    <div>
                      <FormLabel className="text-sm font-medium">
                        Status Aktif
                      </FormLabel>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Supplier aktif muncul di pilihan pembelian
                      </p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* ── Footer ──────────────────────────────────────────────────── */}
            <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Menyimpan..." : "Simpan"}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SuppliersPage() {
  const router = useRouter();

  const {
    suppliers,
    isLoading,
    error,
    createSupplier,
    updateSupplier,
    deleteSupplier,
  } = useSuppliers();

  // ── Filter state ───────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // ── Sheet state ────────────────────────────────────────────────────────────
  const [sheetState, setSheetState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    supplier: Supplier | null;
  }>({ open: false, mode: "create", supplier: null });

  // ── Delete dialog state ────────────────────────────────────────────────────
  const [deleteState, setDeleteState] = useState<{
    open: boolean;
    supplierId: string;
    supplierName: string;
  }>({ open: false, supplierId: "", supplierName: "" });

  // ── Loading states ─────────────────────────────────────────────────────────
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Show hook errors via toast
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // ── Client-side filtering ──────────────────────────────────────────────────
  const filteredSuppliers = useMemo(() => {
    const q = search.toLowerCase();
    return suppliers.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.pic_name ?? "").toLowerCase().includes(q) ||
        (s.phone ?? "").toLowerCase().includes(q);

      const matchesStatus =
        !statusFilter ||
        (statusFilter === "active" && s.is_active === true) ||
        (statusFilter === "inactive" && s.is_active !== true);

      return matchesSearch && matchesStatus;
    });
  }, [suppliers, search, statusFilter]);

  // ── Auto-generate suggested code ───────────────────────────────────────────
  const suggestedCode = `SUP-${String(suppliers.length + 1).padStart(3, "0")}`;

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleFormSubmit = async (data: SupplierFormValues) => {
    setIsSubmitting(true);
    const payload = {
      name: data.name,
      code: data.code,
      pic_name: data.pic_name || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      bank_name: data.bank_name || null,
      bank_account: data.bank_account || null,
      is_active: data.is_active,
    };

    try {
      if (sheetState.mode === "create") {
        const success = await createSupplier(payload);
        if (success) {
          toast.success("Supplier berhasil ditambahkan");
          setSheetState((prev) => ({ ...prev, open: false }));
        }
        // error toast handled by useEffect(error)
      } else if (sheetState.supplier) {
        const success = await updateSupplier(sheetState.supplier.id, payload);
        if (success) {
          toast.success("Supplier berhasil diperbarui");
          setSheetState((prev) => ({ ...prev, open: false }));
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = useCallback(
    async (supplier: Supplier) => {
      const newStatus = !supplier.is_active;
      const success = await updateSupplier(supplier.id, {
        is_active: newStatus,
      });
      if (success) {
        toast.success(`Supplier ${newStatus ? "diaktifkan" : "dinonaktifkan"}`);
      }
    },
    [updateSupplier],
  );

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    const success = await deleteSupplier(deleteState.supplierId);
    setIsDeleting(false);
    if (success) {
      toast.success("Supplier berhasil dihapus");
    }
    setDeleteState((prev) => ({ ...prev, open: false }));
  };

  // ── Column definitions ─────────────────────────────────────────────────────
  const columns: ColumnDef<Supplier>[] = [
    {
      id: "supplier",
      accessorKey: "name",
      header: "Supplier",
      cell: ({ row }) => {
        const s = row.original;
        return (
          <div className="min-w-[160px]">
            <p className="font-semibold leading-snug">{s.name}</p>
            {s.pic_name && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                PIC: {s.pic_name}
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "code",
      header: "Kode",
      cell: ({ row }) => (
        <code className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs tracking-wide">
          {row.original.code}
        </code>
      ),
    },
    {
      id: "contact",
      header: "Kontak",
      cell: ({ row }) => {
        const s = row.original;
        if (!s.phone && !s.email)
          return <span className="text-sm text-muted-foreground">—</span>;
        return (
          <div className="min-w-[150px] space-y-1">
            {s.phone && (
              <div className="flex items-center gap-1.5 text-sm">
                <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{s.phone}</span>
              </div>
            )}
            {s.email && (
              <div className="flex items-center gap-1.5 text-sm">
                <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="max-w-[180px] truncate">{s.email}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "address",
      header: "Alamat",
      cell: ({ row }) => {
        const addr = row.original.address;
        if (!addr)
          return <span className="text-sm text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">
            {addr.length > 30 ? `${addr.slice(0, 30)}…` : addr}
          </span>
        );
      },
    },
    {
      id: "bank",
      header: "Bank",
      cell: ({ row }) => {
        const s = row.original;
        if (!s.bank_name && !s.bank_account)
          return <span className="text-sm text-muted-foreground">—</span>;
        return (
          <span className="text-sm">
            {s.bank_name}
            {s.bank_account ? ` · ${s.bank_account}` : ""}
          </span>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.is_active ? "active" : "inactive"} />
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const s = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Aksi</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => router.push(`/suppliers/${s.id}`)}
              >
                <Eye className="mr-2 h-4 w-4" />
                Lihat Detail
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  setSheetState({ open: true, mode: "edit", supplier: s })
                }
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleToggleActive(s)}>
                {s.is_active ? (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4" />
                    Nonaktifkan
                  </>
                ) : (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4" />
                    Aktifkan
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() =>
                  setDeleteState({
                    open: true,
                    supplierId: s.id,
                    supplierName: s.name,
                  })
                }
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Hapus
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Manajemen Supplier"
        description="Kelola data supplier dan informasi kontak mereka"
        actions={
          <Button
            onClick={() =>
              setSheetState({ open: true, mode: "create", supplier: null })
            }
          >
            <Plus className="mr-2 h-4 w-4" />
            Tambah Supplier
          </Button>
        }
      />

      {/* Filter bar */}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Cari nama, kode, PIC...",
        }}
        filters={[
          {
            key: "status",
            label: "Status",
            value: statusFilter,
            options: [
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Non-aktif" },
            ],
            onChange: setStatusFilter,
          },
        ]}
        onClear={() => {
          setSearch("");
          setStatusFilter("");
        }}
      />

      {/* Data table */}
      <DataTable
        columns={columns}
        data={filteredSuppliers}
        isLoading={isLoading}
        emptyStateTitle={
          search || statusFilter
            ? "Tidak ada supplier yang cocok"
            : "Belum ada supplier"
        }
        emptyStateDescription={
          search || statusFilter
            ? "Coba ubah filter atau kata kunci pencarian"
            : "Tambahkan supplier pertama untuk memulai"
        }
      />

      {/* Create / Edit sheet */}
      <SupplierFormSheet
        open={sheetState.open}
        onOpenChange={(open) => setSheetState((prev) => ({ ...prev, open }))}
        mode={sheetState.mode}
        supplier={sheetState.supplier}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
        suggestedCode={suggestedCode}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) => setDeleteState((prev) => ({ ...prev, open }))}
        title="Hapus Supplier"
        description={`Apakah Anda yakin ingin menghapus supplier "${deleteState.supplierName}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
