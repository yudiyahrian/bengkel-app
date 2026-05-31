"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { serviceSchema, type ServiceFormData } from "@/schemas";
import { createService, updateService } from "@/actions/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { Service } from "@/types";
import { Loader2, Plus } from "lucide-react";

interface ServiceDialogProps {
  service?: Service | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ServiceDialog({ service, open, onOpenChange }: ServiceDialogProps) {
  const router = useRouter();
  const isEdit = !!service;
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } =
    useForm<ServiceFormData>({
      resolver: zodResolver(serviceSchema),
      defaultValues: { name: "", category: "", servicePrice: 0, notes: "" },
    });

  useEffect(() => {
    if (service) {
      reset({
        name: service.name,
        category: service.category || "",
        servicePrice: parseFloat(service.servicePrice),
        notes: service.notes || "",
      });
    } else {
      reset({ name: "", category: "", servicePrice: 0, notes: "" });
    }
  }, [service, reset]);

  const onSubmit = async (data: ServiceFormData) => {
    setLoading(true);
    try {
      const result = isEdit ? await updateService(service!.id, data) : await createService(data);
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
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Layanan" : "Tambah Layanan"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Layanan *</Label>
            <Input {...register("name")} placeholder="Ganti Oli Mesin" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Input {...register("category")} placeholder="Servis Berkala, Rem, AC..." />
          </div>
          <div className="space-y-1.5">
            <Label>Harga Layanan (Rp) *</Label>
            <Input type="number" {...register("servicePrice", { valueAsNumber: true })} placeholder="0" min={0} />
            {errors.servicePrice && <p className="text-xs text-destructive">{errors.servicePrice.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea {...register("notes")} placeholder="Deskripsi atau catatan layanan..." rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEdit ? "Simpan" : "Tambah Layanan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddServiceButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm">
        <Plus className="w-4 h-4 mr-1.5" /> Tambah Layanan
      </Button>
      <ServiceDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
