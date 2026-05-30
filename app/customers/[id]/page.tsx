import { notFound } from "next/navigation";
import { getCustomerWithFullHistory } from "@/actions/customers";
import { formatDate, formatCurrency, getPaymentStatusLabel } from "@/lib/utils";
import { Car, FileText, Phone, Mail, MapPin, Calendar, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const customer = await getCustomerWithFullHistory(id);
  return { title: customer ? `${customer.fullName} – Pelanggan` : "Pelanggan" };
}

export default async function CustomerDetailPage({ params }: PageProps) {
  const { id } = await params;
  const customer = await getCustomerWithFullHistory(id);
  if (!customer) notFound();

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
          <Link href="/customers"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div>
          <h1 className="page-title mb-0">{customer.fullName}</h1>
          <p className="page-subtitle">Detail pelanggan</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Info card */}
        <div className="bg-card rounded-xl border border-border p-5 space-y-4">
          <h3 className="font-semibold text-sm text-foreground">Informasi Pelanggan</h3>
          <div className="space-y-3">
            {[
              { icon: Phone, label: customer.phoneNumber },
              { icon: Mail, label: customer.email || "Belum diisi" },
              { icon: MapPin, label: customer.address || "Belum diisi" },
              { icon: Calendar, label: `Terdaftar ${formatDate(customer.createdAt)}` },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-start gap-2.5">
                <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <span className="text-sm text-foreground">{label}</span>
              </div>
            ))}
          </div>
          {customer.notes && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">{customer.notes}</p>
            </div>
          )}
        </div>

        {/* Vehicles */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-border">
          <div className="flex items-center justify-between p-5 border-b border-border">
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm">Kendaraan ({customer.vehicles?.length || 0})</h3>
            </div>
          </div>
          <div className="divide-y divide-border">
            {customer.vehicles?.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">Belum ada kendaraan</p>
            ) : (
              customer.vehicles?.map((v) => (
                <Link
                  key={v.id}
                  href={`/vehicles/${v.id}`}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Car className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{v.plateNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.brand} {v.model} {v.year && `· ${v.year}`} {v.color && `· ${v.color}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    {v.mileage ? `${v.mileage.toLocaleString()} km` : ""}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-card rounded-xl border border-border">
        <div className="flex items-center gap-2 p-5 border-b border-border">
          <FileText className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm">Riwayat Transaksi ({customer.invoices?.length || 0})</h3>
        </div>
        <div className="divide-y divide-border">
          {customer.invoices?.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Belum ada transaksi</p>
          ) : (
            customer.invoices?.map((inv) => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{inv.invoiceNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {inv.vehicle?.plateNumber} · {formatDate(inv.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full border font-medium",
                    inv.paymentStatus === "paid" && "bg-emerald-500/10 text-emerald-600 border-emerald-200",
                    inv.paymentStatus === "dp" && "bg-amber-500/10 text-amber-600 border-amber-200",
                    inv.paymentStatus === "unpaid" && "bg-red-500/10 text-red-600 border-red-200",
                  )}>
                    {getPaymentStatusLabel(inv.paymentStatus)}
                  </span>
                  <span className="text-sm font-semibold">{formatCurrency(inv.total)}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
