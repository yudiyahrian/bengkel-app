import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth-server";
import { getRevenueChartData } from "@/actions/invoices";
import { ReportsContent } from "@/features/reports/reports-content";
import { ChartSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Laporan" };
export const dynamic = "force-dynamic";

async function ReportsData() {
  const [chart7, chart30, chart90] = await Promise.all([
    getRevenueChartData(7),
    getRevenueChartData(30),
    getRevenueChartData(90),
  ]);
  return <ReportsContent chart7={chart7} chart30={chart30} chart90={chart90} />;
}

export default async function ReportsPage() {
  await requireAdminPage();
  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Laporan & Analitik</h1>
        <p className="page-subtitle">Ringkasan kinerja keuangan workshop</p>
      </div>
      <Suspense fallback={<ChartSkeleton />}>
        <ReportsData />
      </Suspense>
    </div>
  );
}
