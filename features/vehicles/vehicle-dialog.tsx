"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { vehicleSchema, type VehicleFormData } from "@/schemas";
import { createVehicle, updateVehicle } from "@/actions/vehicles";
import { CustomerSelect } from "@/features/customers/customer-select";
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
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { Vehicle } from "@/types";
import { Loader2, Plus } from "lucide-react";

interface VehicleDialogProps {
  vehicle?: Vehicle | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VehicleDialog({
  vehicle,
  open,
  onOpenChange,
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
      customerId: "",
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
        customerId: "",
        plateNumber: "",
        brand: "",
        model: "",
        year: null,
        color: "",
        mileage: 0,
      });
    }
  }, [vehicle, reset]);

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
                  <CustomerSelect
                    value={field.value}
                    onChange={field.onChange}
                    initial={vehicle?.customer}
                  />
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

export function AddVehicleButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm">
        <Plus className="w-4 h-4 mr-1.5" /> Daftarkan Kendaraan
      </Button>
      {open && <VehicleDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
