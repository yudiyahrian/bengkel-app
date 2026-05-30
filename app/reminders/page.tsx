import { Suspense } from "react";
import { getReminders } from "@/actions/reminders";
import { ReminderList } from "@/features/reminders/reminder-list";
import { AddReminderButton } from "@/features/reminders/add-reminder-button";
import { TableSkeleton } from "@/components/ui/skeletons";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pengingat" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

async function ReminderContent({ status }: { status: string }) {
  const data = await getReminders(status || undefined);
  return <ReminderList reminders={data as never} />;
}

export default async function RemindersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const status = params.status || "";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Pengingat</h1>
          <p className="page-subtitle">Kelola jadwal servis dan tagihan pelanggan</p>
        </div>
        <AddReminderButton />
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <ReminderContent status={status} />
      </Suspense>
    </div>
  );
}
