import { Suspense } from "react";
import { getInvoices } from "@/actions/invoices";
import { isAdmin, requireAuth } from "@/lib/auth-server";
import { InvoiceTable } from "@/features/invoices/invoice-table";
import { TableSkeleton } from "@/components/ui/skeletons";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import type { PaymentStatus } from "@/types";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}

async function InvoiceList({ page, search, status }: { page: number; search: string; status?: PaymentStatus }) {
  const [session, data] = await Promise.all([
    requireAuth(),
    getInvoices(page, 10, search, status),
  ]);
  return (
    <InvoiceTable
      data={data}
      search={search}
      status={status}
      canDelete={isAdmin(session)}
    />
  );
}

export default async function InvoicesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const search = params.search || "";
  const status = params.status as PaymentStatus | undefined;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Invoice</h1>
          <p className="page-subtitle">Kelola invoice dan pembayaran</p>
        </div>
        <Button asChild size="sm">
          <Link href="/invoices/new">
            <Plus className="w-4 h-4 mr-1.5" /> Buat Invoice
          </Link>
        </Button>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <InvoiceList page={page} search={search} status={status} />
      </Suspense>
    </div>
  );
}
