"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { ProductForm } from "@/components/products/ProductForm";

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  const router = useRouter();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Produk"
        description="Ubah data produk"
        backHref={`/products/${id}`}
      />
      <div className="rounded-xl border border-border bg-card p-6">
        <ProductForm
          productId={id}
          onSuccess={() => router.push(`/products/${id}`)}
          onCancel={() => router.push(`/products/${id}`)}
        />
      </div>
    </div>
  );
}
