import Link from "next/link";
import { Bell, AlertTriangle, ArrowRight } from "lucide-react";
import { formatDate, generateWhatsAppLink, generateReminderMessage, getReminderTypeLabel } from "@/lib/utils";
import type { Reminder } from "@/types";

interface ReminderWidgetProps {
  overdue: Reminder[];
  upcoming: Reminder[];
}

export function ReminderWidget({ overdue, upcoming }: ReminderWidgetProps) {
  const all = [...overdue.slice(0, 3), ...upcoming.slice(0, 3)].slice(0, 5);

  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-foreground text-sm">Pengingat</h3>
          {overdue.length > 0 && (
            <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium bg-red-500/10 text-red-600">
              {overdue.length}
            </span>
          )}
        </div>
        <Link href="/reminders" className="flex items-center gap-1 text-xs text-primary hover:underline font-medium">
          Semua <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {all.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground text-xs">
          Tidak ada pengingat aktif
        </div>
      ) : (
        <div className="divide-y divide-border">
          {all.map((reminder) => {
            const isOverdue = reminder.reminderDate < new Date();
            const waLink = generateWhatsAppLink(
              reminder.customer?.phoneNumber || "",
              generateReminderMessage(reminder.reminderType, {
                customerName: reminder.customer?.fullName || "",
                plateNumber: reminder.vehicle?.plateNumber || "",
              })
            );
            return (
              <div key={reminder.id} className="px-4 py-3 flex items-start gap-2.5">
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${isOverdue ? "bg-red-500/10" : "bg-amber-500/10"}`}>
                  {isOverdue
                    ? <AlertTriangle className="w-3 h-3 text-red-500" />
                    : <Bell className="w-3 h-3 text-amber-500" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">
                    {reminder.customer?.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {reminder.vehicle?.plateNumber} · {getReminderTypeLabel(reminder.reminderType)}
                  </p>
                  <p className={`text-xs mt-0.5 ${isOverdue ? "text-red-500" : "text-muted-foreground"}`}>
                    {isOverdue ? "Terlambat – " : ""}{formatDate(reminder.reminderDate)}
                  </p>
                </div>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 text-xs px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 font-medium transition-colors"
                  title="Kirim WhatsApp"
                >
                  WA
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
