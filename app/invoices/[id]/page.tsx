import { notFound } from "next/navigation";
import { getInvoiceById } from "@/actions/invoices";
import { isAdmin, requireAuth } from "@/lib/auth-server";
import { formatCurrency, formatDateTime, getPaymentStatusLabel, invoiceProfit } from "@/lib/utils";
import { ArrowLeft, Car, User, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { InvoiceActions } from "@/features/invoices/invoice-actions";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const invoice = await getInvoiceById(id);
  return { title: invoice ? `${invoice.invoiceNumber}` : "Invoice" };
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const invoice = await getInvoiceById(id);
  if (!invoice) notFound();

  const admin = isAdmin(await requireAuth());
  const profit = invoiceProfit(invoice);
  const overpaid = parseFloat(invoice.paidAmount) - parseFloat(invoice.total);

  return (
    <div className="space-y-5 max-w-4xl" id="invoice-print">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8">
            <Link href="/invoices"><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold font-mono">{invoice.invoiceNumber}</h1>
            <p className="text-xs text-muted-foreground">{formatDateTime(invoice.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn(
            "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold border",
            invoice.paymentStatus === "paid" && "bg-emerald-500/10 text-emerald-600 border-emerald-200",
            invoice.paymentStatus === "dp" && "bg-amber-500/10 text-amber-600 border-amber-200",
            invoice.paymentStatus === "unpaid" && "bg-red-500/10 text-red-600 border-red-200",
          )}>
            {getPaymentStatusLabel(invoice.paymentStatus)}
          </span>
          <InvoiceActions invoice={invoice as never} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Customer info */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pelanggan</p>
          </div>
          <div>
            <p className="font-semibold">{invoice.customer?.fullName}</p>
            <p className="text-sm text-muted-foreground">{invoice.customer?.phoneNumber}</p>
            {invoice.customer?.address && (
              <p className="text-xs text-muted-foreground mt-1">{invoice.customer.address}</p>
            )}
          </div>
        </div>

        {/* Vehicle info */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Kendaraan</p>
          </div>
          <div>
            <p className="font-semibold font-mono text-lg">{invoice.vehicle?.plateNumber}</p>
            <p className="text-sm text-muted-foreground">
              {invoice.vehicle?.brand} {invoice.vehicle?.model} {invoice.vehicle?.year && `(${invoice.vehicle.year})`}
            </p>
            {invoice.vehicle?.color && <p className="text-xs text-muted-foreground">{invoice.vehicle.color}</p>}
          </div>
        </div>

        {/* Mechanic & notes */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Detail</p>
          </div>
          <div className="space-y-1.5">
            {invoice.mechanicName && (
              <div>
                <p className="text-xs text-muted-foreground">Mekanik</p>
                <p className="text-sm font-medium">{invoice.mechanicName}</p>
              </div>
            )}
            {invoice.notes && (
              <div>
                <p className="text-xs text-muted-foreground">Catatan</p>
                <p className="text-sm">{invoice.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-5 py-3 border-b border-border bg-muted/50">
          <h3 className="font-semibold text-sm">Item & Layanan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr>
                <th className="px-3 sm:px-5 py-2.5 text-left text-xs font-semibold text-muted-foreground">Item</th>
                <th className="px-3 sm:px-5 py-2.5 text-center text-xs font-semibold text-muted-foreground">Qty</th>
                <th className="px-3 sm:px-5 py-2.5 text-right text-xs font-semibold text-muted-foreground">Harga</th>
                <th className="px-3 sm:px-5 py-2.5 text-right text-xs font-semibold text-muted-foreground">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoice.items?.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="px-3 sm:px-5 py-3">
                    <p className="text-sm font-medium">{item.itemName}</p>
                    <p className="text-xs text-muted-foreground capitalize">{item.itemType}</p>
                  </td>
                  <td className="px-3 sm:px-5 py-3 text-center text-sm">{item.quantity}</td>
                  <td className="px-3 sm:px-5 py-3 text-right text-sm">{formatCurrency(item.price)}</td>
                  <td className="px-3 sm:px-5 py-3 text-right text-sm font-semibold">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="border-t border-border px-5 py-4">
          <div className="flex justify-end">
            <div className="space-y-2 w-64">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(invoice.subtotal)}</span>
              </div>
              {parseFloat(invoice.discount) > 0 && (
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Diskon</span>
                  <span>-{formatCurrency(invoice.discount)}</span>
                </div>
              )}
              {parseFloat(invoice.tax) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Pajak</span>
                  <span>+{formatCurrency(invoice.tax)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold border-t border-border pt-2">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(invoice.total)}</span>
              </div>
              {parseFloat(invoice.paidAmount) > 0 && (
                <>
                  <div className="flex justify-between text-sm text-emerald-600">
                    <span>Dibayar</span>
                    <span>{formatCurrency(invoice.paidAmount)}</span>
                  </div>
                  {parseFloat(invoice.remainingAmount) > 0 && (
                    <div className="flex justify-between text-sm text-amber-600 font-semibold">
                      <span>Sisa</span>
                      <span>{formatCurrency(invoice.remainingAmount)}</span>
                    </div>
                  )}
                  {overpaid >= 1 && (
                    <div className="flex justify-between text-sm text-red-600 font-semibold">
                      <span>Kelebihan bayar</span>
                      <span>{formatCurrency(overpaid)}</span>
                    </div>
                  )}
                </>
              )}
              {invoice.onlinePayments?.map((payment) => (
                <div key={payment.id} className="flex justify-between gap-4 text-xs text-muted-foreground">
                  <span>Dibayar online {formatDateTime(payment.paidAt)}</span>
                  <span className="whitespace-nowrap">{formatCurrency(payment.paidAmount ?? payment.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Profit summary (admin only) */}
      {admin && (
        <div className="bg-emerald-500/5 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Estimasi Profit Invoice Ini</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(profit)}</p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>Margin: {parseFloat(invoice.total) > 0 ? ((profit / parseFloat(invoice.total)) * 100).toFixed(1) : 0}%</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
