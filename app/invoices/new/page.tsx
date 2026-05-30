import { getAllProducts } from "@/actions/products";
import { getAllServices } from "@/actions/products";
import { getCustomers } from "@/actions/customers";
import { InvoiceForm } from "@/features/invoices/invoice-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Buat Invoice Baru" };
export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const [productsData, servicesData, customersData] = await Promise.all([
    getAllProducts(),
    getAllServices(),
    getCustomers(1, 200, ""),
  ]);

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
          <Link href="/invoices"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="page-header mb-0">
          <h1 className="page-title">Buat Invoice Baru</h1>
          <p className="page-subtitle">Isi detail servis dan pembayaran</p>
        </div>
      </div>

      <InvoiceForm
        products={productsData}
        services={servicesData}
        customers={customersData.data}
      />
    </div>
  );
}
