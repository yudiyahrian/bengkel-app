import { Suspense } from "react";
import {
  getDashboardStats,
  getRevenueChartData,
  getRecentInvoices,
} from "@/actions/invoices";
import { getOverdueReminders, getUpcomingReminders } from "@/actions/reminders";
import { getLowStockProducts } from "@/actions/products";
import { isAdmin, requireAuth } from "@/lib/auth-server";
import { DashboardStats } from "@/features/dashboard/dashboard-stats";
import { RevenueChart } from "@/features/dashboard/revenue-chart";
import { RecentInvoices } from "@/features/dashboard/recent-invoices";
import { ReminderWidget } from "@/features/dashboard/reminder-widget";
import { LowStockWidget } from "@/features/dashboard/low-stock-widget";
import { StatCardSkeleton, ChartSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

async function StatsSection() {
  const stats = await getDashboardStats();
  return <DashboardStats stats={stats} />;
}

async function ChartSection() {
  const data = await getRevenueChartData(30);
  return <RevenueChart data={data} />;
}

async function RecentSection() {
  const session = await requireAuth();
  const [invoices, overdueReminders, upcomingReminders, lowStock] =
    await Promise.all([
      getRecentInvoices(5),
      getOverdueReminders(),
      getUpcomingReminders(7),
      getLowStockProducts(),
    ]);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2">
        <RecentInvoices invoices={invoices as never} />
      </div>
      <div className="space-y-4">
        <ReminderWidget
          overdue={overdueReminders as never}
          upcoming={upcomingReminders as never}
        />
        <LowStockWidget
          products={lowStock as never}
          canEdit={isAdmin(session)}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Selamat datang di Spart – ringkasan operasional hari ini
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <StatsSection />
      </Suspense>

      <Suspense fallback={<ChartSkeleton />}>
        <ChartSection />
      </Suspense>

      <Suspense fallback={<ChartSkeleton />}>
        <RecentSection />
      </Suspense>
    </div>
  );
}
