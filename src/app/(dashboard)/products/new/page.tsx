"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { ProductForm } from "@/components/products/ProductForm";

export default function NewProductPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tambah Produk"
        description="Tambah produk baru ke katalog toko"
        backHref="/products"
      />
      <div className="rounded-xl border border-border bg-card p-6">
        <ProductForm
          onSuccess={(id) => router.push(`/products/${id}`)}
          onCancel={() => router.push("/products")}
        />
      </div>
    </div>
  );
}
