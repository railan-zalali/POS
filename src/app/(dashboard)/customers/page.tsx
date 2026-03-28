"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  Eye,
  FileDown,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import {
  downloadCustomerTemplate,
  exportCustomersToExcel,
  type CustomerImportRow,
  parseCustomersFromExcel,
} from "@/lib/excel/customerTemplate";
import { usePermissions } from "@/hooks/usePermissions";
import type { Tables } from "@/types/app";
import { formatCurrency } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import {
  CustomerFormSheet,
  type CustomerFormValues,
} from "@/components/customers/CustomerFormSheet";
import { CustomerImportSheet } from "@/components/customers/CustomerImportSheet";
import {
  ConfirmDialog,
  DataTable,
  FilterBar,
  PageHeader,
  StatusBadge,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Customer = Tables<"customers">;

function normalizeCustomerText(customer: Customer): string {
  return [
    customer.name,
    customer.nik ?? "",
    customer.phone ?? "",
    customer.email ?? "",
    customer.address ?? "",
    customer.village ?? "",
    customer.district ?? "",
    customer.regency ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

function toExcelRow(customer: Customer) {
  return {
    nik: customer.nik ?? "",
    name: customer.name,
    phone: customer.phone ?? "",
    email: customer.email ?? "",
    address: customer.address ?? "",
    village: customer.village ?? "",
    district: customer.district ?? "",
    regency: customer.regency ?? "",
    creditLimit: Number(customer.credit_limit ?? 0),
    totalPurchases: 0,
    totalDebt: Number(customer.outstanding_balance ?? 0),
    isActive: customer.is_active !== false,
    createdAt: customer.created_at ?? "",
  };
}

function CustomerActionMenu({
  customer,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  customer: Customer;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Aksi pelanggan</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => router.push(`/customers/${customer.id}`)}>
          <Eye className="mr-2 h-4 w-4" />
          Lihat Detail
        </DropdownMenuItem>
        {canEdit && (
          <DropdownMenuItem onClick={() => onEdit(customer)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        )}
        {canEdit || canDelete ? <DropdownMenuSeparator /> : null}
        {canDelete && (
          <DropdownMenuItem variant="destructive" onClick={() => onDelete(customer)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Nonaktifkan
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function CustomersPage() {
  const supabase = useMemo(() => createClient(), []);
  const { canCreate, canEdit, canDelete, canImport } = usePermissions();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [regencyFilter, setRegencyFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [creditFilter, setCreditFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteState, setDeleteState] = useState<{
    open: boolean;
    customer: Customer | null;
  }>({ open: false, customer: null });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim().toLowerCase());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("name", { ascending: true });

      if (error) {
        throw error;
      }

      setCustomers(data ?? []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat data pelanggan";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const textMatch =
        !debouncedSearch || normalizeCustomerText(customer).includes(debouncedSearch);
      const regencyMatch = !regencyFilter || customer.regency === regencyFilter;
      const districtMatch = !districtFilter || customer.district === districtFilter;
      const hasDebt = (customer.outstanding_balance ?? 0) > 0;
      const creditMatch =
        !creditFilter ||
        (creditFilter === "debt" && hasDebt) ||
        (creditFilter === "clear" && !hasDebt);

      return textMatch && regencyMatch && districtMatch && creditMatch;
    });
  }, [customers, debouncedSearch, regencyFilter, districtFilter, creditFilter]);

  const regencyOptions = useMemo(
    () =>
      Array.from(
        new Set(customers.map((customer) => customer.regency).filter(Boolean) as string[]),
      ).map((value) => ({ value, label: value })),
    [customers],
  );

  const districtOptions = useMemo(
    () =>
      Array.from(
        new Set(customers.map((customer) => customer.district).filter(Boolean) as string[]),
      ).map((value) => ({ value, label: value })),
    [customers],
  );

  const totalOutstanding = useMemo(
    () => customers.reduce((sum, customer) => sum + (customer.outstanding_balance ?? 0), 0),
    [customers],
  );

  const activeCount = useMemo(
    () => customers.filter((customer) => customer.is_active !== false).length,
    [customers],
  );

  const debtCount = useMemo(
    () => customers.filter((customer) => (customer.outstanding_balance ?? 0) > 0).length,
    [customers],
  );

  const checkCustomerConflicts = async (
    values: Pick<CustomerFormValues, "nik" | "phone">,
    excludeId?: string,
  ): Promise<string | null> => {
    if (values.nik) {
      let query = supabase.from("customers").select("id").eq("nik", values.nik);
      if (excludeId) query = query.neq("id", excludeId);
      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      if (data) return `NIK "${values.nik}" sudah terdaftar untuk pelanggan lain`;
    }

    if (values.phone) {
      let query = supabase.from("customers").select("id").eq("phone", values.phone);
      if (excludeId) query = query.neq("id", excludeId);
      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      if (data) return `Nomor telepon "${values.phone}" sudah terdaftar untuk pelanggan lain`;
    }

    return null;
  };

  const saveCustomer = async (values: CustomerFormValues) => {
    setIsSaving(true);

    try {
      const payload = {
        nik: values.nik?.trim() || null,
        name: values.name.trim(),
        phone: values.phone?.trim() || null,
        email: values.email?.trim() || null,
        address: values.address?.trim() || null,
        village: values.village?.trim() || null,
        district: values.district?.trim() || null,
        regency: values.regency?.trim() || null,
        credit_limit: values.credit_limit ?? 0,
        notes: values.notes?.trim() || null,
        is_active: values.is_active,
        updated_at: new Date().toISOString(),
      };

      const conflictMessage = await checkCustomerConflicts(
        { nik: values.nik?.trim() || "", phone: values.phone?.trim() || "" },
        editingCustomer?.id,
      );

      if (conflictMessage) {
        toast.error(conflictMessage);
        return;
      }

      if (editingCustomer) {
        const { error } = await supabase
          .from("customers")
          .update(payload)
          .eq("id", editingCustomer.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("customers").insert({
          ...payload,
          outstanding_balance: 0,
        });

        if (error) throw error;
      }

      toast.success(
        editingCustomer
          ? "Pelanggan berhasil diperbarui"
          : "Pelanggan berhasil ditambahkan",
      );
      setFormOpen(false);
      setEditingCustomer(null);
      await loadCustomers();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan pelanggan";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleImport = async (rows: CustomerImportRow[]) => {
    setImportLoading(true);

    try {
      let inserted = 0;
      let updated = 0;

      for (const row of rows) {
        const payload = {
          nik: row.nik ?? null,
          name: row.name.trim(),
          phone: row.phone ?? null,
          email: row.email ?? null,
          address: row.address ?? null,
          village: row.village ?? null,
          district: row.district ?? null,
          regency: row.regency ?? null,
          credit_limit: row.creditLimit ?? 0,
          is_active: true,
        };

        if (row.nik) {
          const { data: existing, error: existingError } = await supabase
            .from("customers")
            .select("id")
            .eq("nik", row.nik)
            .maybeSingle();

          if (existingError) throw existingError;

          if (existing?.id) {
            const { error: updateError } = await supabase
              .from("customers")
              .update({ ...payload, updated_at: new Date().toISOString() })
              .eq("id", existing.id);

            if (updateError) throw updateError;
            updated += 1;
            continue;
          }
        }

        const { error: insertError } = await supabase.from("customers").insert({
          ...payload,
          outstanding_balance: 0,
          notes: null,
        });

        if (insertError) throw insertError;
        inserted += 1;
      }

      await loadCustomers();
      toast.success(`Import selesai. ${inserted} ditambahkan, ${updated} diperbarui.`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengimpor pelanggan";
      toast.error(message);
    } finally {
      setImportLoading(false);
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const handleDelete = (customer: Customer) => {
    setDeleteState({ open: true, customer });
  };

  const confirmDelete = async () => {
    if (!deleteState.customer) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("customers")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", deleteState.customer.id);

      if (error) throw error;

      toast.success("Pelanggan berhasil dinonaktifkan");
      setDeleteState({ open: false, customer: null });
      await loadCustomers();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menonaktifkan pelanggan";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: ColumnDef<Customer>[] = [
    {
      id: "customer",
      header: "Pelanggan",
      accessorFn: (row) => row.name,
      cell: ({ row }) => (
        <div>
          <p className="font-semibold">{row.original.name}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {row.original.nik ?? "NIK belum diisi"}
          </p>
        </div>
      ),
    },
    {
      id: "contact",
      header: "Kontak",
      cell: ({ row }) => (
        <div className="space-y-1 text-sm">
          <p className="truncate text-muted-foreground">{row.original.phone ?? "-"}</p>
          <p className="truncate text-muted-foreground">{row.original.email ?? "-"}</p>
        </div>
      ),
    },
    {
      id: "location",
      header: "Wilayah",
      cell: ({ row }) => (
        <div className="space-y-1 text-sm">
          <p className="truncate">
            {row.original.village ?? "-"} / {row.original.district ?? "-"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {row.original.regency ?? "-"}
          </p>
        </div>
      ),
    },
    {
      id: "credit",
      header: "Kredit",
      cell: ({ row }) => (
        <div className="text-right">
          <p className="text-sm font-semibold tabular-nums">
            {formatCurrency(row.original.credit_limit ?? 0)}
          </p>
          <p
            className={cn(
              "text-xs tabular-nums",
              (row.original.outstanding_balance ?? 0) > 0
                ? "text-amber-600"
                : "text-emerald-600",
            )}
          >
            Hutang: {formatCurrency(row.original.outstanding_balance ?? 0)}
          </p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <div className="space-y-1">
          <StatusBadge status={row.original.is_active === false ? "inactive" : "active"} />
          <Badge variant="outline" className="text-[10px]">
            {(row.original.outstanding_balance ?? 0) > 0 ? "Berpiutang" : "Lunas"}
          </Badge>
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <CustomerActionMenu
          customer={row.original}
          canEdit={canEdit("customers")}
          canDelete={canDelete("customers")}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ),
    },
  ];

  const pageActions = (
    <div className="flex flex-wrap items-center gap-2">
      {canImport("customers") && (
        <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
          <Upload className="mr-2 h-4 w-4" />
          Import Excel
        </Button>
      )}
      <Button variant="outline" size="sm" onClick={() => downloadCustomerTemplate()}>
        <FileDown className="mr-2 h-4 w-4" />
        Template
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => exportCustomersToExcel(filteredCustomers.map(toExcelRow))}
      >
        <FileDown className="mr-2 h-4 w-4" />
        Export
      </Button>
      {canCreate("customers") && (
        <Button
          size="sm"
          onClick={() => {
            setEditingCustomer(null);
            setFormOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Tambah Pelanggan
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pelanggan"
        description="Kelola data pelanggan, limit kredit, dan riwayat transaksi."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="mt-1 text-2xl font-bold">{customers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Aktif</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Berpiutang</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{debtCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Piutang</p>
            <p className="mt-1 text-2xl font-bold">{formatCurrency(totalOutstanding)}</p>
          </CardContent>
        </Card>
      </div>

      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Cari nama, NIK, atau HP...",
        }}
        filters={[
          {
            key: "regency",
            label: "Kabupaten",
            value: regencyFilter,
            options: regencyOptions,
            onChange: setRegencyFilter,
          },
          {
            key: "district",
            label: "Kecamatan",
            value: districtFilter,
            options: districtOptions,
            onChange: setDistrictFilter,
          },
          {
            key: "credit",
            label: "Status Kredit",
            value: creditFilter,
            options: [
              { value: "clear", label: "Lunas" },
              { value: "debt", label: "Berpiutang" },
            ],
            onChange: setCreditFilter,
          },
        ]}
        onClear={() => {
          setSearch("");
          setRegencyFilter("");
          setDistrictFilter("");
          setCreditFilter("");
        }}
        actions={pageActions}
      />

      <DataTable
        columns={columns}
        data={filteredCustomers}
        isLoading={isLoading}
        showSearch={false}
        emptyStateTitle="Tidak ada pelanggan"
        emptyStateDescription="Tambahkan pelanggan baru atau ubah filter pencarian."
      />

      <CustomerFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={editingCustomer ? "edit" : "create"}
        customer={editingCustomer}
        onSubmit={saveCustomer}
        isSubmitting={isSaving}
      />

      <CustomerImportSheet
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={handleImport}
        parseFunction={parseCustomersFromExcel}
        templateDownload={downloadCustomerTemplate}
        isLoading={importLoading}
      />

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) => setDeleteState((current) => ({ ...current, open }))}
        title="Nonaktifkan pelanggan"
        description={`Apakah Anda yakin ingin menonaktifkan pelanggan "${deleteState.customer?.name ?? ""}"?`}
        confirmLabel="Nonaktifkan"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
