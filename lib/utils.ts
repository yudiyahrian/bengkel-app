import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num || 0);
}

export function formatDate(
  date: Date | string | null,
  fmt = "dd MMM yyyy",
): string {
  if (!date) return "-";
  return format(new Date(date), fmt, { locale: localeId });
}

export function formatDateTime(date: Date | string | null): string {
  if (!date) return "-";
  return format(new Date(date), "dd MMM yyyy, HH:mm", { locale: localeId });
}

/** The day of a date on the clock of this workshop, for example 2026-12-31 */
export function dayOf(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `INV${year}${month}${day}-${random}`;
}

export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, "");
  const normalizedPhone = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone.startsWith("62")
      ? cleanPhone
      : "62" + cleanPhone;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function generateReminderMessage(
  type: "oil_change" | "periodic_service" | "unpaid_invoice" | "custom",
  data: {
    customerName: string;
    plateNumber: string;
    invoiceNumber?: string;
    amount?: number;
    workshopName?: string;
  },
): string {
  const workshop = data.workshopName || "Spart";

  switch (type) {
    case "oil_change":
      return `Halo Bapak/Ibu ${data.customerName}, kendaraan Anda dengan nomor plat *${data.plateNumber}* sudah waktunya untuk ganti oli. Segera hubungi kami untuk jadwal servis. Terima kasih telah mempercayakan kendaraan Anda kepada *${workshop}*. 🔧`;

    case "periodic_service":
      return `Halo Bapak/Ibu ${data.customerName}, kendaraan Anda dengan nomor plat *${data.plateNumber}* sudah waktunya untuk servis berkala. Jangan lupa untuk menjaga performa kendaraan Anda. Hubungi *${workshop}* untuk booking sekarang. 🚗`;

    case "unpaid_invoice":
      return `Halo Bapak/Ibu ${data.customerName}, kami mengingatkan bahwa invoice *${data.invoiceNumber || ""}* dengan total *${data.amount ? formatCurrency(data.amount) : ""}* masih belum lunas. Mohon segera melakukan pembayaran. Terima kasih. 🙏\n\n*${workshop}*`;

    case "custom":
      return `Halo Bapak/Ibu ${data.customerName}, ada pemberitahuan penting mengenai kendaraan *${data.plateNumber}* Anda dari *${workshop}*. Silahkan hubungi kami untuk informasi lebih lanjut.`;

    default:
      return `Halo Bapak/Ibu ${data.customerName}, ada pesan dari *${workshop}* untuk Anda.`;
  }
}

export function calculateProfit(
  sellingPrice: number | string,
  costPrice: number | string,
  quantity: number = 1,
): number {
  const sp =
    typeof sellingPrice === "string" ? parseFloat(sellingPrice) : sellingPrice;
  const cp = typeof costPrice === "string" ? parseFloat(costPrice) : costPrice;
  return (sp - cp) * quantity;
}

/** What an invoice earns: the items without their cost price, less the discount */
export function invoiceProfit(invoice: {
  discount: string;
  items?: { price: string; costPrice?: string; quantity: number }[];
}): number {
  return (invoice.items ?? []).reduce(
    (sum, item) =>
      sum + calculateProfit(item.price, item.costPrice ?? 0, item.quantity),
    -Number(invoice.discount),
  );
}

export function getPaymentStatusColor(status: string): string {
  switch (status) {
    case "paid":
      return "bg-emerald-500/10 text-emerald-600 border-emerald-200";
    case "dp":
      return "bg-amber-500/10 text-amber-600 border-amber-200";
    default:
      return "bg-red-500/10 text-red-600 border-red-200";
  }
}

export function getPaymentStatusLabel(status: string): string {
  switch (status) {
    case "paid":
      return "Lunas";
    case "dp":
      return "DP";
    case "unpaid":
      return "Belum Bayar";
    default:
      return status;
  }
}

export function getReminderTypeLabel(type: string): string {
  switch (type) {
    case "oil_change":
      return "Ganti Oli";
    case "periodic_service":
      return "Servis Berkala";
    case "unpaid_invoice":
      return "Tagihan Belum Bayar";
    case "custom":
      return "Kustom";
    default:
      return type;
  }
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.slice(0, length) + "…" : str;
}
