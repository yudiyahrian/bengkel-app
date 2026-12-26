import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth-server";
import { getProducts, getProductCategories } from "@/actions/products";
import { ProductTable } from "@/features/products/product-table";
import { AddProductButton } from "@/features/products/add-product-button";
import { TableSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Produk" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string; category?: string }>;
}

async function ProductList({ page, search, category }: { page: number; search: string; category: string }) {
  const [data, categories] = await Promise.all([
    getProducts(page, 10, search, category),
    getProductCategories(),
  ]);
  return <ProductTable data={data} search={search} category={category} categories={categories} />;
}

export default async function ProductsPage({ searchParams }: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const search = params.search || "";
  const category = params.category || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Produk & Sparepart</h1>
          <p className="page-subtitle">Kelola inventaris produk dan stok</p>
        </div>
        <AddProductButton />
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <ProductList page={page} search={search} category={category} />
      </Suspense>
    </div>
  );
}
