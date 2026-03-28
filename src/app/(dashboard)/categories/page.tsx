"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Plus,
  Tag,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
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
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import {
  PageHeader,
  DataTable,
  FilterBar,
  ConfirmDialog,
  StatusBadge,
} from "@/components/shared";

import {
  useCategories,
  type Category,
  type CategoryInsert,
  type CategoryUpdate,
} from "@/hooks/useCategories";
import { usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_COLORS = [
  "#16a34a",
  "#15803d",
  "#0ea5e9",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#dc2626",
  "#ea580c",
  "#d97706",
  "#84cc16",
  "#06b6d4",
  "#6b7280",
];

const QUICK_ICONS = ["🌱", "🌾", "🧪", "🌿", "🛒", "📦", "🔧", "⚗️"];

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const categorySchema = z.object({
  name: z.string().min(1, "Nama kategori wajib diisi"),
  code: z
    .string()
    .min(1, "Kode wajib diisi")
    .max(10, "Kode maksimal 10 karakter"),
  description: z.string().optional(),
  color: z.string().optional(),
  icon: z.string().max(4, "Ikon maksimal 4 karakter").optional(),
  stock_method: z.enum(["FIFO", "FEFO"]),
  is_active: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

// ─── Page Component ───────────────────────────────────────────────────────────

export default function CategoriesPage() {
  const {
    categories,
    isLoading,
    error,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useCategories();

  const { canCreate, canEdit, canDelete } = usePermissions();

  // ── UI State ────────────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Surface hook errors ─────────────────────────────────────────────────────
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // ── Filtered data ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return categories.filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q);
      const matchStatus =
        !statusFilter ||
        (statusFilter === "active"
          ? c.is_active === true
          : c.is_active !== true);
      return matchSearch && matchStatus;
    });
  }, [categories, search, statusFilter]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const openCreate = useCallback(() => {
    setEditingCategory(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((cat: Category) => {
    setEditingCategory(cat);
    setFormOpen(true);
  }, []);

  const openDelete = useCallback((cat: Category) => {
    setDeletingCategory(cat);
    setDeleteOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setFormOpen(false);
    setEditingCategory(null);
  }, []);

  async function handleDelete() {
    if (!deletingCategory) return;
    setIsDeleting(true);
    const ok = await deleteCategory(deletingCategory.id);
    setIsDeleting(false);
    if (ok) {
      toast.success(`Kategori "${deletingCategory.name}" berhasil dihapus`);
      setDeleteOpen(false);
      setDeletingCategory(null);
    }
    // error shown by the useEffect above
  }

  // ── Column Definitions ──────────────────────────────────────────────────────
  const columns: ColumnDef<Category>[] = [
    {
      id: "name",
      header: "Kategori",
      accessorFn: (row) => row.name,
      enableSorting: true,
      cell: ({ row }) => {
        const cat = row.original;
        return (
          <div className="flex items-center gap-3 min-w-0">
            {/* Color dot */}
            <span
              className="h-3 w-3 rounded-full shrink-0 ring-1 ring-black/10"
              style={{ backgroundColor: cat.color ?? "#6b7280" }}
            />
            {/* Icon */}
            {cat.icon && (
              <span className="text-base leading-none select-none shrink-0">
                {cat.icon}
              </span>
            )}
            {/* Name + description */}
            <div className="min-w-0">
              <p className="font-semibold text-sm leading-tight truncate">
                {cat.name}
              </p>
              {cat.description && (
                <p className="text-xs text-muted-foreground truncate max-w-[220px] mt-0.5">
                  {cat.description}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: "code",
      header: "Kode",
      accessorKey: "code",
      enableSorting: true,
      cell: ({ row }) => (
        <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-mono font-medium tracking-wider">
          {row.original.code}
        </span>
      ),
    },
    {
      id: "stock_method",
      header: "Metode Stok",
      accessorKey: "stock_method",
      cell: ({ row }) => {
        const method = row.original.stock_method;
        if (!method)
          return <span className="text-muted-foreground text-xs">—</span>;
        return (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
              method === "FIFO"
                ? "bg-blue-100 text-blue-700"
                : "bg-emerald-100 text-emerald-700",
            )}
          >
            {method}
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
      enableSorting: false,
      cell: ({ row }) => {
        const cat = row.original;
        const hasEdit = canEdit("categories");
        const hasDelete = canDelete("categories");
        if (!hasEdit && !hasDelete) return null;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 data-[state=open]:bg-muted"
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Buka menu aksi</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {hasEdit && (
                <DropdownMenuItem onClick={() => openEdit(cat)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </DropdownMenuItem>
              )}
              {hasEdit && hasDelete && <DropdownMenuSeparator />}
              {hasDelete && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => openDelete(cat)}
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Manajemen Kategori"
        description="Kelola kategori produk untuk pengelompokan yang lebih mudah."
        actions={
          canCreate("categories") ? (
            <Button onClick={openCreate} className="gap-2">
              <Plus className="h-4 w-4" />
              Tambah Kategori
            </Button>
          ) : undefined
        }
      />

      {/* Filter Bar */}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Cari nama atau kode kategori…",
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

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        emptyStateTitle="Belum ada kategori"
        emptyStateDescription="Mulai dengan menambahkan kategori produk pertama Anda."
      />

      {/* Form Sheet */}
      <CategoryFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        editingCategory={editingCategory}
        createCategory={createCategory}
        updateCategory={updateCategory}
        onSuccess={handleCloseForm}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Hapus Kategori?"
        description={`Yakin ingin menghapus kategori "${deletingCategory?.name}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus"
        onConfirm={handleDelete}
        isLoading={isDeleting}
        variant="destructive"
      />
    </div>
  );
}

// ─── CategoryFormSheet ────────────────────────────────────────────────────────

interface CategoryFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCategory: Category | null;
  createCategory: (data: CategoryInsert) => Promise<boolean>;
  updateCategory: (id: string, data: CategoryUpdate) => Promise<boolean>;
  onSuccess: () => void;
}

function CategoryFormSheet({
  open,
  onOpenChange,
  editingCategory,
  createCategory,
  updateCategory,
  onSuccess,
}: CategoryFormSheetProps) {
  const isEditing = Boolean(editingCategory);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      color: CATEGORY_COLORS[0],
      icon: "",
      stock_method: "FEFO",
      is_active: true,
    },
  });

  // Pre-fill on edit / reset on create whenever sheet opens
  useEffect(() => {
    if (!open) return;
    if (editingCategory) {
      form.reset({
        name: editingCategory.name,
        code: editingCategory.code,
        description: editingCategory.description ?? "",
        color: editingCategory.color ?? CATEGORY_COLORS[0],
        icon: editingCategory.icon ?? "",
        stock_method:
          (editingCategory.stock_method as "FIFO" | "FEFO") ?? "FEFO",
        is_active: editingCategory.is_active ?? true,
      });
    } else {
      form.reset({
        name: "",
        code: "",
        description: "",
        color: CATEGORY_COLORS[0],
        icon: "",
        stock_method: "FEFO",
        is_active: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingCategory]);

  async function onSubmit(values: CategoryFormValues) {
    const payload = {
      name: values.name.trim(),
      code: values.code.toUpperCase().trim(),
      description: values.description?.trim() || null,
      color: values.color || null,
      icon: values.icon?.trim() || null,
      stock_method: values.stock_method,
      is_active: values.is_active,
    };

    const ok =
      isEditing && editingCategory
        ? await updateCategory(editingCategory.id, payload as CategoryUpdate)
        : await createCategory(payload as CategoryInsert);

    if (ok) {
      toast.success(
        isEditing ? "Kategori berhasil diperbarui" : "Kategori berhasil dibuat",
      );
      onSuccess();
    }
    // Errors are surfaced by the parent's useEffect
  }

  const selectedColor = form.watch("color");
  const selectedIcon = form.watch("icon");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="gap-0 overflow-hidden"
        style={{ maxWidth: "520px" }}
      >
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          {/* Mini preview badge */}
          <div className="flex items-center gap-2 mb-2">
            <span
              className="h-8 w-8 rounded-lg flex items-center justify-center text-lg ring-1 ring-black/10 shrink-0"
              style={{
                backgroundColor: (selectedColor ?? "#6b7280") + "22",
                borderColor: selectedColor ?? "#6b7280",
              }}
            >
              {selectedIcon || (
                <Tag className="h-4 w-4 text-muted-foreground" />
              )}
            </span>
            <div className="min-w-0">
              <SheetTitle>
                {isEditing ? "Edit Kategori" : "Tambah Kategori"}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {isEditing
                  ? "Perbarui informasi kategori produk."
                  : "Isi detail untuk membuat kategori produk baru."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* ── Scrollable Form ────────────────────────────────────────────────── */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col flex-1 min-h-0"
          >
            <ScrollArea className="flex-1">
              <div className="px-6 py-5 space-y-5">
                {/* Nama Kategori */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Nama Kategori{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="cth: Pupuk & Nutrisi"
                          autoFocus
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Kode */}
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Kode <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="cth: PUPUK"
                          maxLength={10}
                          className="font-mono tracking-widest uppercase"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase())
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Deskripsi */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deskripsi</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Deskripsi singkat kategori (opsional)"
                          rows={3}
                          className="resize-none"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Warna */}
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Warna</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <div className="grid grid-cols-6 gap-2">
                            {CATEGORY_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-label={`Pilih warna ${c}`}
                                className={cn(
                                  "w-7 h-7 rounded-md cursor-pointer ring-offset-background transition-all duration-150",
                                  field.value === c
                                    ? "ring-2 ring-primary ring-offset-2 scale-110 shadow-md"
                                    : "hover:scale-105 hover:shadow-sm ring-1 ring-black/10",
                                )}
                                style={{ backgroundColor: c }}
                                onClick={() => field.onChange(c)}
                              />
                            ))}
                          </div>
                          {/* Selected color preview */}
                          {field.value && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span
                                className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10"
                                style={{ backgroundColor: field.value }}
                              />
                              <span className="font-mono">{field.value}</span>
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Ikon */}
                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ikon</FormLabel>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          {/* Live preview */}
                          <div
                            className="h-10 w-10 rounded-xl flex items-center justify-center text-xl shrink-0 border transition-colors"
                            style={{
                              backgroundColor:
                                (selectedColor ?? "#6b7280") + "18",
                              borderColor: (selectedColor ?? "#6b7280") + "55",
                            }}
                          >
                            {field.value || (
                              <span className="text-muted-foreground text-xs">
                                ?
                              </span>
                            )}
                          </div>
                          <FormControl>
                            <Input
                              placeholder="🌱"
                              maxLength={4}
                              className="w-24 text-center text-lg"
                              {...field}
                              value={field.value ?? ""}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Ketik emoji atau teks (maks 4 karakter)
                          </p>
                        </div>
                        {/* Quick select */}
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_ICONS.map((icon) => (
                            <button
                              key={icon}
                              type="button"
                              title={`Pilih ikon ${icon}`}
                              className={cn(
                                "h-8 w-8 rounded-lg text-base flex items-center justify-center border transition-all duration-150",
                                field.value === icon
                                  ? "bg-primary/10 border-primary shadow-sm scale-105"
                                  : "border-border hover:bg-muted hover:border-muted-foreground/30",
                              )}
                              onClick={() =>
                                field.onChange(field.value === icon ? "" : icon)
                              }
                            >
                              {icon}
                            </button>
                          ))}
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Metode Stok */}
                <FormField
                  control={form.control}
                  name="stock_method"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Metode Stok <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="space-y-2"
                        >
                          {/* FIFO */}
                          <label
                            htmlFor="radio-fifo"
                            className={cn(
                              "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors",
                              field.value === "FIFO"
                                ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30"
                                : "border-border hover:bg-muted/40",
                            )}
                          >
                            <RadioGroupItem
                              value="FIFO"
                              id="radio-fifo"
                              className="mt-0.5 shrink-0"
                            />
                            <div>
                              <p className="text-sm font-semibold leading-tight">
                                FIFO
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                First In First Out — cocok untuk alat &
                                peralatan
                              </p>
                            </div>
                          </label>

                          {/* FEFO */}
                          <label
                            htmlFor="radio-fefo"
                            className={cn(
                              "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors",
                              field.value === "FEFO"
                                ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30"
                                : "border-border hover:bg-muted/40",
                            )}
                          >
                            <RadioGroupItem
                              value="FEFO"
                              id="radio-fefo"
                              className="mt-0.5 shrink-0"
                            />
                            <div>
                              <p className="text-sm font-semibold leading-tight">
                                FEFO{" "}
                                <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400 ml-1">
                                  ✓ Rekomendasi
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                First Expired First Out — untuk pupuk, obat &
                                benih
                              </p>
                            </div>
                          </label>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Status Aktif */}
                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem>
                      <div
                        className={cn(
                          "flex items-center gap-4 rounded-xl border p-4 transition-colors",
                          field.value
                            ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20"
                            : "border-border bg-muted/30",
                        )}
                      >
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="flex-1 min-w-0">
                          <FormLabel className="text-sm font-medium cursor-pointer">
                            Status Aktif
                          </FormLabel>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {field.value
                              ? "Kategori aktif dan tersedia untuk produk"
                              : "Kategori tidak aktif, tidak tampil di pilihan"}
                          </p>
                        </div>
                        <StatusBadge
                          status={field.value ? "active" : "inactive"}
                        />
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </ScrollArea>

            {/* ── Footer ─────────────────────────────────────────────────────── */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-background shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={form.formState.isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="gap-2 min-w-[100px]"
              >
                {form.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {isEditing ? "Perbarui" : "Simpan"}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
