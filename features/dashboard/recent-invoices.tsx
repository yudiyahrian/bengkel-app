import Link from "next/link";
import { formatCurrency, formatDateTime, getPaymentStatusLabel } from "@/lib/utils";
import { FileText, ArrowRight } from "lucide-react";
import type { Invoice } from "@/types";
import { cn } from "@/lib/utils";

interface RecentInvoicesProps {
  invoices: Invoice[];
}

export function RecentInvoices({ invoices }: RecentInvoicesProps) {
  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="flex items-center justify-between p-5 border-b border-border">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-foreground">Invoice Terbaru</h3>
        </div>
        <Link
          href="/invoices"
          className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
        >
          Lihat semua <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {invoices.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground text-sm">
          Belum ada invoice hari ini
        </div>
      ) : (
        <div className="divide-y divide-border">
          {invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/invoices/${inv.id}`}
              className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-3.5 h-3.5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{inv.invoiceNumber}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {inv.customer?.fullName} · {inv.vehicle?.plateNumber}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-foreground">{formatCurrency(inv.total)}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(inv.createdAt)}</p>
                </div>
                <span className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border",
                  inv.paymentStatus === "paid" && "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900",
                  inv.paymentStatus === "dp" && "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900",
                  inv.paymentStatus === "unpaid" && "bg-red-500/10 text-red-600 border-red-200 dark:border-red-900",
                )}>
                  {getPaymentStatusLabel(inv.paymentStatus)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
