import { Suspense } from "react";
import { getVehicles } from "@/actions/vehicles";
import { getCustomers } from "@/actions/customers";
import { VehicleTable } from "@/features/vehicles/vehicle-table";
import { AddVehicleButton } from "@/features/vehicles/add-vehicle-button";
import { TableSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kendaraan" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

async function VehicleList({ page, search }: { page: number; search: string }) {
  const [data, customersData] = await Promise.all([
    getVehicles(page, 10, search),
    getCustomers(1, 200),
  ]);
  return <VehicleTable data={data} search={search} customers={customersData.data} />;
}

export default async function VehiclesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const search = params.search || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Kendaraan</h1>
          <p className="page-subtitle">Kelola data kendaraan pelanggan</p>
        </div>
        <AddVehicleButton />
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <VehicleList page={page} search={search} />
      </Suspense>
    </div>
  );
}
