"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { vehicleSchema, type VehicleFormData } from "@/schemas";
import { createVehicle, updateVehicle } from "@/actions/vehicles";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { Vehicle, Customer } from "@/types";
import { Loader2, Plus } from "lucide-react";

interface VehicleDialogProps {
  vehicle?: Vehicle | null;
  customers: Customer[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCustomerId?: string;
}

export function VehicleDialog({
  vehicle,
  customers,
  open,
  onOpenChange,
  defaultCustomerId,
}: VehicleDialogProps) {
  const router = useRouter();
  const isEdit = !!vehicle;
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<VehicleFormData>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      customerId: defaultCustomerId || "",
      plateNumber: "",
      brand: "",
      model: "",
      year: null,
      color: "",
      mileage: 0,
    },
  });

  useEffect(() => {
    if (vehicle) {
      reset({
        customerId: vehicle.customerId,
        plateNumber: vehicle.plateNumber,
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        color: vehicle.color || "",
        mileage: vehicle.mileage || 0,
      });
    } else {
      reset({
        customerId: defaultCustomerId || "",
        plateNumber: "",
        brand: "",
        model: "",
        year: null,
        color: "",
        mileage: 0,
      });
    }
  }, [vehicle, reset, defaultCustomerId]);

  const onSubmit = async (data: VehicleFormData) => {
    setLoading(true);
    try {
      const result = isEdit
        ? await updateVehicle(vehicle!.id, data)
        : await createVehicle(data);
      if (result.success) {
        toast.success(result.message);
        onOpenChange(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Kendaraan" : "Daftarkan Kendaraan"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>Pemilik *</Label>
              <Controller
                name="customerId"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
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
                )}
              />
              {errors.customerId && (
                <p className="text-xs text-destructive">
                  {errors.customerId.message}
                </p>
              )}
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label>Nomor Plat *</Label>
              <Input
                {...register("plateNumber")}
                placeholder="B 1234 ABC"
                className="font-mono uppercase"
              />
              {errors.plateNumber && (
                <p className="text-xs text-destructive">
                  {errors.plateNumber.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Merek *</Label>
              <Input {...register("brand")} placeholder="Toyota, Honda..." />
              {errors.brand && (
                <p className="text-xs text-destructive">
                  {errors.brand.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Model *</Label>
              <Input {...register("model")} placeholder="Avanza, Vario..." />
              {errors.model && (
                <p className="text-xs text-destructive">
                  {errors.model.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Tahun</Label>
              <Input
                type="number"
                {...register("year", { valueAsNumber: true })}
                placeholder="2020"
                min={1950}
                max={2026}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Warna</Label>
              <Input {...register("color")} placeholder="Putih, Hitam..." />
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label>Kilometer Saat Ini</Label>
              <Input
                type="number"
                {...register("mileage", { valueAsNumber: true })}
                placeholder="0"
                min={0}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEdit ? "Simpan" : "Daftarkan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddVehicleButton({
  defaultCustomerId,
}: {
  defaultCustomerId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const handleOpen = async () => {
    const { getCustomers } = await import("@/actions/customers");
    const data = await getCustomers(1, 200);
    setCustomers(data.data);
    setOpen(true);
  };

  return (
    <>
      <Button onClick={handleOpen} size="sm">
        <Plus className="w-4 h-4 mr-1.5" /> Daftarkan Kendaraan
      </Button>
      {open && (
        <VehicleDialog
          customers={customers}
          open={open}
          onOpenChange={setOpen}
          defaultCustomerId={defaultCustomerId}
        />
      )}
    </>
  );
}
