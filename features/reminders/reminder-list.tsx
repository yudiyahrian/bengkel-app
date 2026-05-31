"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { updateReminderStatus, deleteReminder } from "@/actions/reminders";
import {
  generateWhatsAppLink,
  generateReminderMessage,
  formatDate,
  getReminderTypeLabel,
} from "@/lib/utils";
import {
  MessageSquare,
  Check,
  Trash2,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Reminder } from "@/types";
import { XenditPaymentButton } from "@/features/payments/xendit-payment-button";

const STATUS_TABS = [
  { label: "Semua", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Terkirim", value: "sent" },
  { label: "Selesai", value: "done" },
  { label: "Dibatalkan", value: "cancelled" },
];

const TYPE_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  oil_change: Bell,
  periodic_service: Clock,
  unpaid_invoice: AlertTriangle,
  custom: Bell,
};

const TYPE_COLORS: Record<string, string> = {
  oil_change: "bg-blue-500/10 text-blue-600 border-blue-200",
  periodic_service: "bg-purple-500/10 text-purple-600 border-purple-200",
  unpaid_invoice: "bg-red-500/10 text-red-600 border-red-200",
  custom: "bg-muted text-muted-foreground border-border",
};

interface ReminderListProps {
  reminders: Reminder[];
}

export function ReminderList({ reminders }: ReminderListProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = activeTab
    ? reminders.filter((r) => r.status === activeTab)
    : reminders;

  const handleSendWA = (reminder: Reminder) => {
    const message =
      reminder.message ||
      generateReminderMessage(reminder.reminderType, {
        customerName: reminder.customer?.fullName || "",
        plateNumber: reminder.vehicle?.plateNumber || "",
        invoiceNumber: reminder.invoice?.invoiceNumber,
        amount: reminder.invoice
          ? parseFloat(reminder.invoice.remainingAmount)
          : undefined,
      });
    const link = generateWhatsAppLink(
      reminder.customer?.phoneNumber || "",
      message,
    );
    window.open(link, "_blank");

    // Auto-mark as sent
    updateReminderStatus(reminder.id, "sent").then(() => router.refresh());
  };

  const handleMarkDone = async (id: string) => {
    const result = await updateReminderStatus(id, "done");
    if (result.success) {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.error);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await deleteReminder(deleteId);
    if (result.success) {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.error);
    setDeleteId(null);
  };

  const overdueCount = reminders.filter(
    (r) => r.status === "pending" && new Date(r.reminderDate) < new Date(),
  ).length;

  return (
    <div className="space-y-4">
      {overdueCount > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-200 dark:border-red-900">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-400">
            <span className="font-semibold">{overdueCount} pengingat</span>{" "}
            sudah melewati tanggal jatuh tempo
          </p>
        </div>
      )}

      {/* Status tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {STATUS_TABS.map((tab) => {
          const count = tab.value
            ? reminders.filter((r) => r.status === tab.value).length
            : reminders.length;
          return (
            <Button
              key={tab.value}
              variant={activeTab === tab.value ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab.value)}
              className="gap-1.5"
            >
              {tab.label}
              <span
                className={cn(
                  "text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center",
                  activeTab === tab.value
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {count}
              </span>
            </Button>
          );
        })}
      </div>

      {/* Reminder cards */}
      {filtered.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-12 text-center text-muted-foreground">
          <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Tidak ada pengingat</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((reminder) => {
            const isOverdue =
              reminder.status === "pending" &&
              new Date(reminder.reminderDate) < new Date();
            const TypeIcon = TYPE_ICONS[reminder.reminderType] || Bell;

            return (
              <div
                key={reminder.id}
                className={cn(
                  "bg-card rounded-xl border p-4 flex items-start gap-4 transition-all",
                  isOverdue
                    ? "border-red-200 dark:border-red-900/60 bg-red-500/5"
                    : "border-border",
                )}
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                    TYPE_COLORS[reminder.reminderType] || "bg-muted",
                  )}
                >
                  <TypeIcon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="font-semibold text-sm">
                      {reminder.customer?.fullName}
                    </p>
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full border",
                        TYPE_COLORS[reminder.reminderType],
                      )}
                    >
                      {getReminderTypeLabel(reminder.reminderType)}
                    </span>
                    {isOverdue && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 border border-red-200 dark:border-red-900 font-medium">
                        Terlambat
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {reminder.vehicle?.plateNumber} · {reminder.vehicle?.brand}{" "}
                    {reminder.vehicle?.model}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Jatuh tempo:{" "}
                    <span
                      className={isOverdue ? "text-red-600 font-medium" : ""}
                    >
                      {formatDate(reminder.reminderDate)}
                    </span>
                  </p>
                  {reminder.message && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2 italic">
                      "{reminder.message}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {reminder.status !== "done" &&
                    reminder.status !== "cancelled" && (
                      <>
                        {/* Payment link — only for unpaid invoice reminders that have an invoice */}
                        {reminder.reminderType === "unpaid_invoice" &&
                          reminder.invoice &&
                          reminder.invoice.paymentStatus !== "paid" && (
                            <XenditPaymentButton
                              invoiceId={reminder.invoice.id}
                              invoiceNumber={reminder.invoice.invoiceNumber}
                              amount={parseFloat(
                                reminder.invoice.remainingAmount,
                              )}
                              customerName={reminder.customer?.fullName || ""}
                              customerPhone={
                                reminder.customer?.phoneNumber || ""
                              }
                              plateNumber={reminder.vehicle?.plateNumber || ""}
                              variant="outline"
                              size="sm"
                              autoWhatsApp
                            />
                          )}

                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                          onClick={() => handleSendWA(reminder)}
                          title="Kirim WhatsApp"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline text-xs">WA</span>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-emerald-600"
                          onClick={() => handleMarkDone(reminder.id)}
                          title="Tandai selesai"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}
                  {reminder.status === "done" && (
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteId(reminder.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={handleDelete}
        title="Hapus Pengingat"
        description="Pengingat yang dihapus tidak dapat dipulihkan."
      />
    </div>
  );
}
