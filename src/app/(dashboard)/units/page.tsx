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
  Ruler,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
  useUnits,
  type Unit,
  type UnitInsert,
  type UnitUpdate,
} from "@/hooks/useUnits";
import { usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESET_UNITS = [
  { name: "Kilogram", symbol: "Kg" },
  { name: "Liter", symbol: "L" },
  { name: "Pcs", symbol: "Pcs" },
  { name: "Botol", symbol: "Btl" },
  { name: "Karton", symbol: "Ktn" },
  { name: "Sak", symbol: "Sak" },
  { name: "Gram", symbol: "g" },
  { name: "Mililiter", symbol: "mL" },
] as const;

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const unitSchema = z.object({
  name: z.string().min(1, "Nama satuan wajib diisi"),
  symbol: z
    .string()
    .min(1, "Simbol wajib diisi")
    .max(10, "Simbol maksimal 10 karakter"),
  description: z.string().optional(),
  is_active: z.boolean(),
});

type UnitFormValues = z.infer<typeof unitSchema>;

// ─── Page Component ───────────────────────────────────────────────────────────

export default function UnitsPage() {
  const {
    units,
    isLoading,
    error,
    createUnit,
    updateUnit,
    deleteUnit,
  } = useUnits();

  const { canCreate, canEdit, canDelete } = usePermissions();

  // ── UI State ────────────────────────────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // ── Surface hook errors ─────────────────────────────────────────────────────
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // ── Filtered data ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return units.filter((u) => {
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        (u.symbol ?? "").toLowerCase().includes(q);
      const matchStatus =
        !statusFilter ||
        (statusFilter === "active"
          ? u.is_active !== false
          : u.is_active === false);
      return matchSearch && matchStatus;
    });
  }, [units, search, statusFilter]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const openCreate = useCallback(() => {
    setEditingUnit(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((unit: Unit) => {
    setEditingUnit(unit);
    setFormOpen(true);
  }, []);

  const openDelete = useCallback((unit: Unit) => {
    setDeletingUnit(unit);
    setDeleteOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setFormOpen(false);
    setEditingUnit(null);
  }, []);

  async function handleToggleActive(unit: Unit) {
    setTogglingId(unit.id);
    const newState = unit.is_active === false ? true : false;
    const ok = await updateUnit(unit.id, { is_active: newState });
    setTogglingId(null);
    if (ok) {
      toast.success(
        newState
          ? `Satuan "${unit.name}" berhasil diaktifkan`
          : `Satuan "${unit.name}" berhasil dinonaktifkan`,
      );
    }
    // errors shown by useEffect above
  }

  async function handleDelete() {
    if (!deletingUnit) return;
    setIsDeleting(true);
    const ok = await deleteUnit(deletingUnit.id);
    setIsDeleting(false);
    if (ok) {
      toast.success(`Satuan "${deletingUnit.name}" berhasil dihapus`);
      setDeleteOpen(false);
      setDeletingUnit(null);
    }
    // errors shown by useEffect above
  }

  // ── Column Definitions ──────────────────────────────────────────────────────
  const columns: ColumnDef<Unit>[] = [
    {
      id: "name",
      header: "Satuan",
      accessorFn: (row) => row.name,
      enableSorting: true,
      cell: ({ row }) => {
        const unit = row.original;
        return (
          <div className="flex items-center gap-3 min-w-0">
            {/* Symbol badge */}
            <div className="h-9 w-9 rounded-lg bg-primary/8 border border-primary/20 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-primary leading-none">
                {unit.symbol ?? unit.name.slice(0, 3)}
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm leading-tight">{unit.name}</p>
              {unit.symbol && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Simbol:{" "}
                  <span className="font-mono font-medium">{unit.symbol}</span>
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: "description",
      header: "Deskripsi",
      accessorKey: "description",
      cell: ({ row }) => {
        const desc = row.original.description;
        if (!desc) return <span className="text-muted-foreground text-xs">—</span>;
        return (
          <p className="text-sm text-muted-foreground truncate max-w-[240px]">
            {desc}
          </p>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge
          status={row.original.is_active !== false ? "active" : "inactive"}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const unit = row.original;
        const hasEdit = canEdit("products");
        const hasDelete = canDelete("products");
        const isToggling = togglingId === unit.id;

        if (!hasEdit && !hasDelete) return null;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 data-[state=open]:bg-muted"
                disabled={isToggling}
              >
                {isToggling ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MoreHorizontal className="h-4 w-4" />
                )}
                <span className="sr-only">Buka menu aksi</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {hasEdit && (
                <DropdownMenuItem onClick={() => openEdit(unit)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </DropdownMenuItem>
              )}
              {hasEdit && (
                <DropdownMenuItem
                  onClick={() => handleToggleActive(unit)}
                >
                  {unit.is_active !== false ? (
                    <>
                      <ToggleLeft className="h-4 w-4" />
                      Nonaktifkan
                    </>
                  ) : (
                    <>
                      <ToggleRight className="h-4 w-4 text-emerald-600" />
                      <span className="text-emerald-600">Aktifkan</span>
                    </>
                  )}
                </DropdownMenuItem>
              )}
              {hasDelete && <DropdownMenuSeparator />}
              {hasDelete && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => openDelete(unit)}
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
        title="Unit Satuan"
        description="Kelola satuan ukuran produk seperti Kg, Liter, Pcs, dan lainnya."
        actions={
          canCreate("products") ? (
            <Button onClick={openCreate} className="gap-2">
              <Plus className="h-4 w-4" />
              Tambah Satuan
            </Button>
          ) : undefined
        }
      />

      {/* Filter Bar */}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Cari nama, kode, atau simbol…",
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

      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{units.length}</span>{" "}
          total satuan
        </span>
        <span className="h-1 w-1 rounded-full bg-border" />
        <span>
          <span className="font-semibold text-emerald-600">
            {units.filter((u) => u.is_active !== false).length}
          </span>{" "}
          aktif
        </span>
        {filtered.length !== units.length && (
          <>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>
              Menampilkan{" "}
              <span className="font-semibold text-foreground">
                {filtered.length}
              </span>{" "}
              hasil filter
            </span>
          </>
        )}
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        emptyStateTitle="Belum ada satuan"
        emptyStateDescription="Mulai dengan menambahkan satuan ukuran atau pilih dari preset yang tersedia."
      />

      {/* Form Sheet */}
      <UnitFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        editingUnit={editingUnit}
        createUnit={createUnit}
        updateUnit={updateUnit}
        onSuccess={handleCloseForm}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Hapus Satuan?"
        description={`Yakin ingin menghapus satuan "${deletingUnit?.name}"? Satuan yang masih digunakan produk tidak dapat dihapus.`}
        confirmLabel="Hapus"
        onConfirm={handleDelete}
        isLoading={isDeleting}
        variant="destructive"
      />
    </div>
  );
}

// ─── UnitFormSheet ────────────────────────────────────────────────────────────

interface UnitFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUnit: Unit | null;
  createUnit: (data: UnitInsert) => Promise<boolean>;
  updateUnit: (id: string, data: UnitUpdate) => Promise<boolean>;
  onSuccess: () => void;
}

function UnitFormSheet({
  open,
  onOpenChange,
  editingUnit,
  createUnit,
  updateUnit,
  onSuccess,
}: UnitFormSheetProps) {
  const isEditing = Boolean(editingUnit);

  const form = useForm<UnitFormValues>({
    resolver: zodResolver(unitSchema),
    defaultValues: {
      name: "",
      symbol: "",
      description: "",
      is_active: true,
    } as UnitFormValues,
  });

  // Pre-fill on edit / reset on create whenever sheet opens
  useEffect(() => {
    if (!open) return;
    if (editingUnit) {
      form.reset({
        name: editingUnit.name,
        symbol: editingUnit.symbol ?? "",
        description: editingUnit.description ?? "",
        is_active: editingUnit.is_active !== false,
      });
    } else {
      form.reset({
        name: "",
        symbol: "",
        description: "",
        is_active: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingUnit]);

  // Apply quick preset
  function applyPreset(preset: (typeof PRESET_UNITS)[number]) {
    form.setValue("name", preset.name, { shouldValidate: true });
    form.setValue("symbol", preset.symbol, { shouldValidate: true });
  }

  async function onSubmit(values: UnitFormValues) {
    const payload = {
      name: values.name.trim(),
      symbol: values.symbol.trim() || null,
      description: values.description?.trim() || null,
      is_active: values.is_active,
    };

    const ok =
      isEditing && editingUnit
        ? await updateUnit(editingUnit.id, payload as UnitUpdate)
        : await createUnit(payload as UnitInsert);

    if (ok) {
      toast.success(
        isEditing ? "Satuan berhasil diperbarui" : "Satuan berhasil dibuat",
      );
      onSuccess();
    }
    // Errors surfaced by parent's useEffect
  }

  const nameValue = form.watch("name");
  const symbolValue = form.watch("symbol");
  const isActive = form.watch("is_active");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="gap-0 overflow-hidden"
        style={{ maxWidth: "500px" }}
      >
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          {/* Live preview card */}
          <div
            className={cn(
              "flex items-center gap-4 p-4 rounded-xl border-2 mb-3 transition-colors",
              isActive
                ? "bg-primary/5 border-primary/20"
                : "bg-muted/40 border-border",
            )}
          >
            {/* Symbol circle */}
            <div
              className={cn(
                "h-14 w-14 rounded-xl flex items-center justify-center shrink-0 border-2 transition-colors",
                isActive
                  ? "bg-primary/10 border-primary/30"
                  : "bg-muted border-border",
              )}
            >
              <span
                className={cn(
                  "text-lg font-bold leading-none transition-colors",
                  symbolValue
                    ? isActive
                      ? "text-primary"
                      : "text-muted-foreground"
                    : "text-muted-foreground/40",
                )}
              >
                {symbolValue || (
                  <Ruler className="h-5 w-5 text-muted-foreground/40" />
                )}
              </span>
            </div>
            {/* Name + symbol text */}
            <div className="min-w-0 flex-1">
              <p className="font-bold text-base leading-tight truncate">
                {nameValue || (
                  <span className="text-muted-foreground font-normal text-sm">
                    Nama satuan…
                  </span>
                )}
              </p>
              {symbolValue && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {nameValue ? `${nameValue} (${symbolValue})` : symbolValue}
                </p>
              )}
            </div>
            <StatusBadge status={isActive ? "active" : "inactive"} />
          </div>

          <div>
            <SheetTitle>
              {isEditing ? "Edit Satuan" : "Tambah Satuan"}
            </SheetTitle>
            <SheetDescription className="text-xs mt-0.5">
              {isEditing
                ? "Perbarui informasi unit satuan."
                : "Isi detail untuk menambahkan unit satuan baru."}
            </SheetDescription>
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

                {/* Quick Presets */}
                {!isEditing && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Preset Cepat
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_UNITS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150",
                            nameValue === preset.name &&
                              symbolValue === preset.symbol
                              ? "bg-primary text-primary-foreground border-primary shadow-sm"
                              : "bg-muted/60 border-border text-foreground hover:bg-muted hover:border-muted-foreground/30",
                          )}
                        >
                          <span className="font-mono text-[10px] opacity-70">
                            {preset.symbol}
                          </span>
                          {preset.name}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-dashed pt-1" />
                  </div>
                )}

                {/* Nama Satuan */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Nama Satuan <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="cth: Kilogram"
                          autoFocus={!isEditing}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Simbol & Kode (2-col) */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Simbol */}
                  <FormField
                    control={form.control}
                    name="symbol"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Simbol <span className="text-destructive">*</span>
                        </FormLabel>
                        <div className="relative">
                          <FormControl>
                            <Input
                              placeholder="cth: Kg"
                              maxLength={10}
                              className="pr-10"
                              {...field}
                            />
                          </FormControl>
                          {/* Inline preview */}
                          {field.value && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary font-bold pointer-events-none">
                              {field.value}
                            </span>
                          )}
                        </div>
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
                              ? "Satuan aktif dan tersedia untuk produk"
                              : "Satuan tidak aktif, tidak tampil di pilihan"}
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

            {/* Footer */}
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
