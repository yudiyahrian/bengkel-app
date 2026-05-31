"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { reminderSchema, type ReminderFormData } from "@/schemas";
import { createReminder } from "@/actions/reminders";
import { getCustomers } from "@/actions/customers";
import { getVehiclesByCustomer } from "@/actions/vehicles";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import type { Customer, Vehicle } from "@/types";

export function AddReminderButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [reminderDate, setReminderDate] = useState("");
  const [loading, setLoading] = useState(false);

  const { handleSubmit, reset, control, setValue, watch, register } =
    useForm<ReminderFormData>({
      resolver: zodResolver(reminderSchema),
      defaultValues: {
        customerId: "",
        vehicleId: "",
        reminderType: "periodic_service",
        reminderDate: new Date(),
        message: "",
      },
    });

  const handleOpen = async () => {
    const data = await getCustomers(1, 200);
    setCustomers(data.data);
    setOpen(true);
  };

  const handleCustomerChange = async (customerId: string) => {
    setValue("customerId", customerId);
    setValue("vehicleId", "");
    const vList = await getVehiclesByCustomer(customerId);
    setVehicles(vList as Vehicle[]);
  };

  const onSubmit = async (data: ReminderFormData) => {
    setLoading(true);
    try {
      const result = await createReminder({
        ...data,
        reminderDate: reminderDate ? new Date(reminderDate) : data.reminderDate,
      });
      if (result.success) {
        toast.success(result.message);
        setOpen(false);
        reset();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button onClick={handleOpen} size="sm">
        <Plus className="w-4 h-4 mr-1.5" /> Tambah Pengingat
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Tambah Pengingat</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pelanggan *</Label>
              <Select onValueChange={handleCustomerChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pelanggan..." />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.fullName} – {c.phoneNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Kendaraan *</Label>
              <Controller
                name="vehicleId"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value} disabled={vehicles.length === 0}>
                    <SelectTrigger>
                      <SelectValue placeholder={vehicles.length === 0 ? "Pilih pelanggan dulu" : "Pilih kendaraan..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.plateNumber} – {v.brand} {v.model}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Jenis Pengingat *</Label>
                <Controller
                  name="reminderType"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="oil_change">Ganti Oli</SelectItem>
                        <SelectItem value="periodic_service">Servis Berkala</SelectItem>
                        <SelectItem value="unpaid_invoice">Tagihan</SelectItem>
                        <SelectItem value="custom">Kustom</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Tanggal *</Label>
                <input
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Pesan Kustom (opsional)</Label>
              <Textarea
                {...register("message")}
                placeholder="Biarkan kosong untuk pesan otomatis..."
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>Batal</Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Buat Pengingat
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
