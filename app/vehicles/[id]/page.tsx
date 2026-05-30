import { notFound } from "next/navigation";
import { getVehicleById } from "@/actions/vehicles";
import { formatDate, formatCurrency } from "@/lib/utils";
import { ArrowLeft, Car, User, Wrench, AlertCircle, CheckCircle2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { EstimationSection } from "@/features/vehicles/estimation-section";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await getVehicleById(id);
  return { title: vehicle ? `${vehicle.plateNumber}` : "Kendaraan" };
}

export default async function VehicleDetailPage({ params }: PageProps) {
  const { id } = await params;
  const vehicle = await getVehicleById(id);
  if (!vehicle) notFound();

  const activeEstimations = vehicle.estimations?.filter((e) => e.status !== "solved") || [];
  const solvedEstimations = vehicle.estimations?.filter((e) => e.status === "solved") || [];

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
          <Link href="/vehicles"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wide">{vehicle.plateNumber}</h1>
          <p className="text-xs text-muted-foreground">{vehicle.brand} {vehicle.model} {vehicle.year && `(${vehicle.year})`}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Vehicle info */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Kendaraan</p>
          </div>
          <div className="space-y-2">
            {[
              ["Merek/Model", `${vehicle.brand} ${vehicle.model}`],
              ["Tahun", vehicle.year?.toString() || "-"],
              ["Warna", vehicle.color || "-"],
              ["Kilometer", vehicle.mileage ? `${vehicle.mileage.toLocaleString("id-ID")} km` : "-"],
              ["Servis Terakhir", formatDate(vehicle.lastServiceDate)],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-medium">{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Owner */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pemilik</p>
          </div>
          {vehicle.customer ? (
            <div className="space-y-2">
              <p className="font-semibold">{vehicle.customer.fullName}</p>
              <p className="text-sm text-muted-foreground">{vehicle.customer.phoneNumber}</p>
              {vehicle.customer.address && (
                <p className="text-xs text-muted-foreground">{vehicle.customer.address}</p>
              )}
              <Button variant="outline" size="sm" asChild className="mt-2 w-full">
                <Link href={`/customers/${vehicle.customer.id}`}>Lihat Profil</Link>
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Data pemilik tidak ditemukan</p>
          )}
        </div>

        {/* Quick stats */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Statistik</p>
          </div>
          <div className="space-y-2">
            {[
              ["Total Invoice", vehicle.invoices?.length || 0],
              ["Masalah Aktif", activeEstimations.length],
              ["Masalah Selesai", solvedEstimations.length],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Estimations section */}
      <EstimationSection
        vehicleId={vehicle.id}
        activeEstimations={activeEstimations as never}
        solvedEstimations={solvedEstimations as never}
      />

      {/* Service history */}
      <div className="bg-card rounded-xl border border-border">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-border">
          <Wrench className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm">Riwayat Servis ({vehicle.invoices?.length || 0})</h3>
        </div>
        <div className="divide-y divide-border">
          {vehicle.invoices?.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Belum ada riwayat servis</p>
          ) : (
            vehicle.invoices?.map((inv) => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-mono font-semibold text-primary">{inv.invoiceNumber}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(inv.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full border font-medium",
                    inv.paymentStatus === "paid" && "bg-emerald-500/10 text-emerald-600 border-emerald-200",
                    inv.paymentStatus === "dp" && "bg-amber-500/10 text-amber-600 border-amber-200",
                    inv.paymentStatus === "unpaid" && "bg-red-500/10 text-red-600 border-red-200",
                  )}>
                    {inv.paymentStatus === "paid" ? "Lunas" : inv.paymentStatus === "dp" ? "DP" : "Belum Bayar"}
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
