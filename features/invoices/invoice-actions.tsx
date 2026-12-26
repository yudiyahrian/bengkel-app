"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updatePaymentStatus } from "@/actions/invoices";
import {
  generateWhatsAppLink,
  generateReminderMessage,
  formatCurrency,
} from "@/lib/utils";
import {
  MoreHorizontal,
  CreditCard,
  MessageSquare,
  Download,
  Printer,
  Loader2,
} from "lucide-react";
import { XenditPaymentButton } from "@/features/payments/xendit-payment-button";
import type { Invoice } from "@/types";

interface InvoiceActionsProps {
  invoice: Invoice & {
    customer: { fullName: string; phoneNumber: string };
    vehicle: { plateNumber: string };
  };
}

export function InvoiceActions({ invoice }: InvoiceActionsProps) {
  const router = useRouter();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(invoice.paymentStatus);
  const [paidAmount, setPaidAmount] = useState(
    parseFloat(invoice.paidAmount) || 0,
  );
  const [saving, setSaving] = useState(false);

  const openPayment = () => {
    // An online payment may have come in since this page was opened
    setPaymentStatus(invoice.paymentStatus);
    setPaidAmount(parseFloat(invoice.paidAmount) || 0);
    setPaymentOpen(true);
  };

  const handleUpdatePayment = async () => {
    setSaving(true);
    try {
      const result = await updatePaymentStatus(
        invoice.id,
        paymentStatus,
        // "Lunas" is always the whole total, the server fills it in
        paymentStatus === "dp" ? paidAmount : 0,
      );
      if (result.success) {
        toast.success(result.message);
        setPaymentOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("Spart", 14, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text("Workshop Management System", 14, 27);

    // Invoice number + date
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`INVOICE: ${invoice.invoiceNumber}`, pageWidth - 14, 20, {
      align: "right",
    });
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(
      new Date(invoice.createdAt).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
      pageWidth - 14,
      27,
      { align: "right" },
    );

    // Divider
    doc.setDrawColor(200);
    doc.line(14, 32, pageWidth - 14, 32);

    // Customer & Vehicle
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text("PELANGGAN", 14, 40);
    doc.text("KENDARAAN", pageWidth / 2, 40);
    doc.setTextColor(0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(invoice.customer?.fullName || "-", 14, 47);
    doc.text(invoice.vehicle?.plateNumber || "-", pageWidth / 2, 47);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80);
    doc.text(invoice.customer?.phoneNumber || "", 14, 53);

    // Items table
    const tableData = (invoice.items || []).map((item) => [
      item.itemName,
      item.itemType === "product" ? "Produk" : "Jasa",
      item.quantity.toString(),
      formatCurrency(item.price),
      formatCurrency(item.total),
    ]);

    autoTable(doc, {
      startY: 62,
      head: [["Item", "Tipe", "Qty", "Harga", "Total"]],
      body: tableData,
      theme: "striped",
      headStyles: { fillColor: [124, 58, 237], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        0: { cellWidth: 70 },
        2: { halign: "center" },
        3: { halign: "right" },
        4: { halign: "right" },
      },
    });

    // Summary
    const finalY = (doc as any).lastAutoTable.finalY + 8;
    const summaryX = pageWidth - 70;

    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text("Subtotal:", summaryX, finalY);
    doc.text(formatCurrency(invoice.subtotal), pageWidth - 14, finalY, {
      align: "right",
    });

    if (parseFloat(invoice.discount) > 0) {
      doc.text("Diskon:", summaryX, finalY + 6);
      doc.setTextColor(34, 197, 94);
      doc.text(
        `-${formatCurrency(invoice.discount)}`,
        pageWidth - 14,
        finalY + 6,
        { align: "right" },
      );
      doc.setTextColor(100);
    }

    if (parseFloat(invoice.tax) > 0) {
      doc.text("Pajak:", summaryX, finalY + 12);
      doc.text(formatCurrency(invoice.tax), pageWidth - 14, finalY + 12, {
        align: "right",
      });
    }

    doc.setDrawColor(200);
    doc.line(summaryX, finalY + 16, pageWidth - 14, finalY + 16);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0);
    doc.text("TOTAL:", summaryX, finalY + 23);
    doc.setTextColor(124, 58, 237);
    doc.text(formatCurrency(invoice.total), pageWidth - 14, finalY + 23, {
      align: "right",
    });

    // Status
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const statusColors: Record<string, [number, number, number]> = {
      paid: [34, 197, 94],
      dp: [251, 191, 36],
      unpaid: [239, 68, 68],
    };
    const [r, g, b] = statusColors[invoice.paymentStatus] || [100, 100, 100];
    doc.setTextColor(r, g, b);
    doc.text(
      `Status: ${invoice.paymentStatus === "paid" ? "LUNAS" : invoice.paymentStatus === "dp" ? "DP" : "BELUM BAYAR"}`,
      14,
      finalY + 23,
    );

    // Footer
    doc.setTextColor(150);
    doc.setFontSize(8);
    doc.text(
      "Terima kasih telah mempercayakan kendaraan Anda kepada Spart",
      pageWidth / 2,
      285,
      { align: "center" },
    );

    doc.save(`${invoice.invoiceNumber}.pdf`);
    toast.success("PDF berhasil diunduh");
  };

  const handleSendWA = () => {
    const message = generateReminderMessage("unpaid_invoice", {
      customerName: invoice.customer?.fullName || "",
      plateNumber: invoice.vehicle?.plateNumber || "",
      invoiceNumber: invoice.invoiceNumber,
      amount: parseFloat(invoice.remainingAmount),
    });
    const link = generateWhatsAppLink(
      invoice.customer?.phoneNumber || "",
      message,
    );
    window.open(link, "_blank");
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Xendit payment link — only show when not fully paid */}
        {invoice.paymentStatus !== "paid" && (
          <XenditPaymentButton
            invoiceId={invoice.id}
            invoiceNumber={invoice.invoiceNumber}
            customerName={invoice.customer?.fullName || ""}
            customerPhone={invoice.customer?.phoneNumber || ""}
            plateNumber={invoice.vehicle?.plateNumber || ""}
            variant="default"
            size="sm"
          />
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={handleSendWA}
          className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">WA Reminder</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={openPayment}>
              <CreditCard className="w-4 h-4 mr-2" /> Update Pembayaran
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleExportPDF}>
              <Download className="w-4 h-4 mr-2" /> Export PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" /> Print Invoice
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Payment update dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Update Pembayaran</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="bg-muted/50 rounded-lg p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total</span>
                <span className="font-semibold">
                  {formatCurrency(invoice.total)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Status Pembayaran</Label>
              <Select
                value={paymentStatus}
                onValueChange={(v) =>
                  setPaymentStatus(v as typeof paymentStatus)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unpaid">Belum Bayar</SelectItem>
                  <SelectItem value="dp">DP / Bayar Sebagian</SelectItem>
                  <SelectItem value="paid">Lunas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentStatus === "dp" && (
              <div className="space-y-1.5">
                <Label>Jumlah Dibayar (Rp)</Label>
                <Input
                  type="number"
                  value={paidAmount}
                  onChange={(e) =>
                    setPaidAmount(parseFloat(e.target.value) || 0)
                  }
                  min={0}
                  className={paidAmount <= 0 ? "border-destructive" : ""}
                />
                {paidAmount <= 0 && (
                  <p className="text-[10px] text-destructive mt-1">
                    Jumlah bayar tidak boleh nol.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Sisa:{" "}
                  {formatCurrency(
                    Math.max(0, parseFloat(invoice.total) - paidAmount),
                  )}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleUpdatePayment} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
