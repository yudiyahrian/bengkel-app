import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth-server";
import { getServices } from "@/actions/products";
import { ServiceTable } from "@/features/services/service-table";
import { AddServiceButton } from "@/features/services/add-service-button";
import { TableSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Layanan" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

async function ServiceList({ page, search }: { page: number; search: string }) {
  const data = await getServices(page, 10, search);
  return <ServiceTable data={data} search={search} />;
}

export default async function ServicesPage({ searchParams }: PageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const search = params.search || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Layanan & Jasa</h1>
          <p className="page-subtitle">Kelola daftar layanan servis workshop</p>
        </div>
        <AddServiceButton />
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <ServiceList page={page} search={search} />
      </Suspense>
    </div>
  );
}
