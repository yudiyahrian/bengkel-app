"use client";

import { useForm, Controller } from "react-hook-form";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { stockAdjustmentSchema, type StockAdjustmentFormData } from "@/schemas";
import { adjustStock } from "@/actions/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { Product } from "@/types";
import { Loader2, Package } from "lucide-react";

interface StockAdjustDialogProps {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StockAdjustDialog({ product, open, onOpenChange }: StockAdjustDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, control, watch, formState: { errors } } =
    useForm<StockAdjustmentFormData>({
      resolver: zodResolver(stockAdjustmentSchema),
      defaultValues: { productId: product.id, movementType: "in", quantity: 1, notes: "" },
    });

  const movementType = watch("movementType");
  const quantity = watch("quantity") || 0;

  const newStock = movementType === "in"
    ? product.stock + quantity
    : movementType === "out"
    ? product.stock - quantity
    : quantity;

  const onSubmit = async (data: StockAdjustmentFormData) => {
    setLoading(true);
    try {
      const result = await adjustStock(data);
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
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Penyesuaian Stok</DialogTitle>
        </DialogHeader>

        <div className="bg-muted/50 rounded-lg p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Package className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold">{product.name}</p>
            <p className="text-xs text-muted-foreground">Stok saat ini: <span className="font-medium">{product.stock} {product.unit}</span></p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("productId")} />

          <div className="space-y-1.5">
            <Label>Jenis Penyesuaian</Label>
            <Controller
              name="movementType"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in">Stok Masuk (+)</SelectItem>
                    <SelectItem value="out">Stok Keluar (-)</SelectItem>
                    <SelectItem value="adjustment">Penyesuaian (set nilai)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Jumlah ({product.unit})</Label>
            <Input
              type="number"
              {...register("quantity", { valueAsNumber: true })}
              min={movementType === "adjustment" ? 0 : 1}
              placeholder="1"
            />
            {errors.quantity && <p className="text-xs text-destructive">{errors.quantity.message}</p>}
          </div>

          {(quantity > 0 || movementType === "adjustment") && (
            <div className={`rounded-lg p-2.5 text-sm flex justify-between ${newStock < 0 ? "bg-red-500/10" : "bg-muted/50"}`}>
              <span className="text-muted-foreground">Stok setelah penyesuaian:</span>
              <span className={`font-semibold ${newStock < 0 ? "text-red-600" : "text-foreground"}`}>
                {newStock} {product.unit}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea {...register("notes")} placeholder="Alasan penyesuaian stok..." rows={2} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
            <Button type="submit" disabled={loading || newStock < 0}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
