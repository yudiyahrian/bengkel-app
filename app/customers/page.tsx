import { Suspense } from "react";
import { getCustomers } from "@/actions/customers";
import { CustomerTable } from "@/features/customers/customer-table";
import { AddCustomerButton } from "@/features/customers/add-customer-button";
import { TableSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pelanggan" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

async function CustomerList({
  page,
  search,
}: {
  page: number;
  search: string;
}) {
  const data = await getCustomers(page, 10, search);
  return <CustomerTable data={data} search={search} />;
}

export default async function CustomersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const search = params.search || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Pelanggan</h1>
          <p className="page-subtitle">Kelola data pelanggan workshop</p>
        </div>
        <AddCustomerButton />
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <CustomerList page={page} search={search} />
      </Suspense>
    </div>
  );
}
