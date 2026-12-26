"use client";

import { useState } from "react";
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
  createXenditPaymentLink,
  type XenditPaymentLink,
} from "@/actions/xendit";
import {
  formatCurrency,
  formatDateTime,
  generateWhatsAppLink,
} from "@/lib/utils";
import {
  CreditCard,
  Copy,
  MessageSquare,
  ExternalLink,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface XenditPaymentButtonProps {
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  plateNumber: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "icon";
  /** If true, after creating the link it immediately opens the WA send dialog */
  autoWhatsApp?: boolean;
}

export function XenditPaymentButton({
  invoiceId,
  invoiceNumber,
  customerName,
  customerPhone,
  plateNumber,
  variant = "outline",
  size = "sm",
  autoWhatsApp = false,
}: XenditPaymentButtonProps) {
  const [loading, setLoading] = useState(false);
  const [paymentLink, setPaymentLink] = useState<XenditPaymentLink | null>(
    null,
  );
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const result = await createXenditPaymentLink(invoiceId);
      if (!result.success || !result.data) {
        toast.error(result.error ?? "Gagal membuat link pembayaran");
        return;
      }
      setPaymentLink(result.data);
      setDialogOpen(true);

      if (autoWhatsApp) {
        openWhatsApp(result.data);
      }
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const openWhatsApp = (link: XenditPaymentLink) => {
    const message = buildPaymentMessage(link);
    const waUrl = generateWhatsAppLink(customerPhone, message);
    window.open(waUrl, "_blank");
  };

  const buildPaymentMessage = (link: XenditPaymentLink) =>
    `Halo Bapak/Ibu *${customerName}*, berikut adalah tagihan servis kendaraan *${plateNumber}* dari *Spart*.\n\n` +
    `📋 No. Invoice: *${invoiceNumber}*\n` +
    `💰 Total Tagihan: *${formatCurrency(link.amount)}*\n\n` +
    `Silahkan lakukan pembayaran melalui link berikut:\n${link.invoiceUrl}\n\n` +
    `Link berlaku sampai ${formatDateTime(link.expiresAt)}. Terima kasih 🙏`;

  const handleCopy = () => {
    if (!paymentLink) return;
    navigator.clipboard.writeText(paymentLink.invoiceUrl);
    toast.success("Link disalin!");
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleCreate}
        disabled={loading}
        className="gap-1.5"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <CreditCard className="w-3.5 h-3.5" />
        )}
        {size !== "icon" && (loading ? "Membuat..." : "Link Bayar")}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Link Pembayaran Siap
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Invoice summary */}
            <div className="bg-muted/50 rounded-lg p-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Invoice</span>
                <span className="font-mono font-semibold">{invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pelanggan</span>
                <span className="font-medium">{customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Tagihan</span>
                <span className="font-bold text-primary">
                  {formatCurrency(paymentLink?.amount ?? 0)}
                </span>
              </div>
            </div>

            {/* Payment link */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Link Pembayaran
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-muted rounded-lg px-3 py-2 text-xs font-mono text-muted-foreground truncate">
                  {paymentLink?.invoiceUrl}
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 flex-shrink-0"
                  onClick={handleCopy}
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Payment methods note */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">
                Pelanggan dapat membayar via{" "}
                <span className="font-medium text-foreground">
                  Transfer Bank, Virtual Account, QRIS, GoPay, OVO, Dana,
                  ShopeePay
                </span>{" "}
                dan metode lainnya.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              className="flex-1 gap-1.5"
              onClick={() =>
                paymentLink && window.open(paymentLink.invoiceUrl, "_blank")
              }
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Buka Link
            </Button>
            <Button
              className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                if (paymentLink) openWhatsApp(paymentLink);
              }}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Kirim WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
