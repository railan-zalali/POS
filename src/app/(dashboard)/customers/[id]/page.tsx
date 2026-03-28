"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeft,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  TrendingUp,
  User,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/app";
import { DataTable, FormSkeleton, PageHeader, StatusBadge } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Customer = Tables<"customers">;
type SaleTransaction = Tables<"sales_transactions">;

const transactionStatusLabel: Record<string, string> = {
  completed: "Selesai",
  paid: "Lunas",
  credit: "Kredit",
  pending: "Menunggu",
  cancelled: "Dibatalkan",
};

function formatTransactionStatus(status: string | null) {
  if (!status) return "—";
  return transactionStatusLabel[status.toLowerCase()] ?? status;
}

function formatPaymentMethod(method: string) {
  return method
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<SaleTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [transactionsLoading, setTransactionsLoading] = useState(true);

  useEffect(() => {
    const loadCustomer = async () => {
      setLoading(true);

      try {
        const { data, error } = await supabase
          .from("customers")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          router.replace("/customers");
          return;
        }

        setCustomer(data);
      } catch (err) {
        console.error("[CustomerDetailPage] loadCustomer:", err);
        router.replace("/customers");
      } finally {
        setLoading(false);
      }
    };

    loadCustomer();
  }, [id, router, supabase]);

  useEffect(() => {
    const loadTransactions = async () => {
      setTransactionsLoading(true);

      try {
        const { data, error } = await supabase
          .from("sales_transactions")
          .select("*")
          .eq("customer_id", id)
          .order("transaction_date", { ascending: false });

        if (error) throw error;

        setTransactions(data ?? []);
      } catch (err) {
        console.error("[CustomerDetailPage] loadTransactions:", err);
      } finally {
        setTransactionsLoading(false);
      }
    };

    loadTransactions();
  }, [id, supabase]);

  const totals = useMemo(() => {
    const totalSpent = transactions.reduce((sum, trx) => sum + (trx.total_amount ?? 0), 0);
    const totalCredit = transactions.reduce((sum, trx) => sum + (trx.credit_amount ?? 0), 0);

    return {
      totalSpent,
      totalCredit,
      transactionCount: transactions.length,
    };
  }, [transactions]);

  const transactionColumns: ColumnDef<SaleTransaction>[] = [
    {
      accessorKey: "invoice_number",
      header: "Invoice",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="font-mono text-xs font-medium">{row.original.invoice_number}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.customer_name ?? customer?.name ?? "-"}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "transaction_date",
      header: "Tanggal",
      cell: ({ row }) => (
        <div className="space-y-1">
          <p className="text-sm">{formatDateTime(row.original.transaction_date)}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.created_at ? formatDate(row.original.created_at) : "-"}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "total_amount",
      header: "Total",
      cell: ({ row }) => (
        <div className="text-right">
          <p className="font-semibold tabular-nums">
            {formatCurrency(row.original.total_amount ?? 0)}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatCurrency(row.original.amount_paid ?? 0)} dibayar
          </p>
        </div>
      ),
    },
    {
      accessorKey: "payment_method",
      header: "Metode",
      cell: ({ row }) => (
        <Badge variant="outline" className="capitalize">
          {formatPaymentMethod(String(row.original.payment_method))}
        </Badge>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={formatTransactionStatus(row.original.status)} />
      ),
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <FormSkeleton />
      </div>
    );
  }

  if (!customer) return null;

  const hasDebt = (customer.outstanding_balance ?? 0) > 0;
  const availableCredit = Math.max(
    0,
    (customer.credit_limit ?? 0) - (customer.outstanding_balance ?? 0),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.name}
        description={`Kode: ${customer.code ?? "-"}`}
        backHref="/customers"
        actions={
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Limit Kredit</p>
            <p className="mt-1 text-2xl font-bold">{formatCurrency(customer.credit_limit ?? 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className={cn("mt-1 text-2xl font-bold", hasDebt ? "text-amber-600" : "text-emerald-600")}>
              {formatCurrency(customer.outstanding_balance ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Sisa Kredit</p>
            <p className="mt-1 text-2xl font-bold text-sky-600">
              {formatCurrency(availableCredit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Transaksi</p>
            <p className="mt-1 text-2xl font-bold">{totals.transactionCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Informasi Pelanggan</h2>
                  <p className="text-sm text-muted-foreground">
                    Data master dan kontak pelanggan.
                  </p>
                </div>
                <StatusBadge status={customer.is_active === false ? "inactive" : "active"} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <User className="h-3 w-3" />
                    NIK
                  </p>
                  <p className="font-mono text-sm font-medium">{customer.nik ?? "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    Email
                  </p>
                  <p className="text-sm font-medium">{customer.email ?? "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    Telepon
                  </p>
                  <p className="text-sm font-medium">{customer.phone ?? "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    Wilayah
                  </p>
                  <p className="text-sm font-medium">
                    {customer.village ?? "-"} / {customer.district ?? "-"} / {customer.regency ?? "-"}
                  </p>
                </div>
              </div>

              <div className="space-y-1 border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">Alamat</p>
                <p className="text-sm leading-relaxed">{customer.address ?? "-"}</p>
              </div>

              {customer.notes && (
                <div className="space-y-1 border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">Catatan</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {customer.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Riwayat Transaksi</h2>
                  <p className="text-sm text-muted-foreground">
                    Transaksi yang mengacu pada pelanggan ini.
                  </p>
                </div>
                <Badge variant="outline">{transactions.length} transaksi</Badge>
              </div>

              <div className="mt-4">
                <DataTable
                  columns={transactionColumns}
                  data={transactions}
                  isLoading={transactionsLoading}
                  showSearch={false}
                  showPagination={transactions.length > 10}
                  pageSize={10}
                  emptyStateTitle="Belum ada transaksi"
                  emptyStateDescription="Riwayat transaksi pelanggan akan tampil di sini."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="text-base font-semibold">Ringkasan Keuangan</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Limit Kredit</span>
                  <span className="font-medium">{formatCurrency(customer.credit_limit ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className={cn("font-medium", hasDebt ? "text-amber-600" : "text-emerald-600")}>
                    {formatCurrency(customer.outstanding_balance ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sisa Kredit</span>
                  <span className="font-medium text-sky-600">{formatCurrency(availableCredit)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Belanja</span>
                  <span className="font-medium">{formatCurrency(totals.totalSpent)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Kredit Dipakai</span>
                  <span className="font-medium">{formatCurrency(totals.totalCredit)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-6">
              <h2 className="text-base font-semibold">Akses Cepat</h2>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/sales">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Lihat Transaksi
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/customers">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Kembali ke Daftar
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-6">
              <h2 className="text-base font-semibold">Status Aplikasi Kredit</h2>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <p className="text-sm text-muted-foreground">
                  {hasDebt
                    ? "Pelanggan masih memiliki saldo outstanding."
                    : "Pelanggan sedang dalam kondisi lunas."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-sky-600" />
                <p className="text-sm text-muted-foreground">
                  Limit dapat dipakai hingga {formatCurrency(availableCredit)}.
                </p>
              </div>
              {customer.created_at && (
                <p className="text-xs text-muted-foreground">
                  Ditambahkan pada {formatDate(customer.created_at)}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
