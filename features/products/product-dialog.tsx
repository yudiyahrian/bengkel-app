"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema, type ProductFormData } from "@/schemas";
import { createProduct, updateProduct } from "@/actions/products";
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
import type { Product } from "@/types";
import { Loader2 } from "lucide-react";

interface ProductDialogProps {
  product?: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductDialog({
  product,
  open,
  onOpenChange,
}: ProductDialogProps) {
  const router = useRouter();
  const isEdit = !!product;
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      category: "",
      costPrice: 0,
      sellingPrice: 0,
      stock: 0,
      minimumStock: 5,
      unit: "pcs",
    },
  });

  const costPrice = watch("costPrice") || 0;
  const sellingPrice = watch("sellingPrice") || 0;
  const profit = sellingPrice - costPrice;
  const margin =
    sellingPrice > 0 ? ((profit / sellingPrice) * 100).toFixed(1) : "0";

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        category: product.category || "",
        costPrice: parseFloat(product.costPrice),
        sellingPrice: parseFloat(product.sellingPrice),
        stock: product.stock,
        minimumStock: product.minimumStock,
        unit: product.unit || "pcs",
      });
    } else {
      reset({
        name: "",
        category: "",
        costPrice: 0,
        sellingPrice: 0,
        stock: 0,
        minimumStock: 5,
        unit: "pcs",
      });
    }
  }, [product, reset]);

  const onSubmit = async (data: ProductFormData) => {
    setLoading(true);
    try {
      const result = isEdit
        ? await updateProduct(product!.id, data)
        : await createProduct(data);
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
          <DialogTitle>{isEdit ? "Edit Produk" : "Tambah Produk"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>Nama Produk *</Label>
              <Input
                {...register("name")}
                placeholder="Oli Mesin Shell 10W-40"
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Input
                {...register("category")}
                placeholder="Oli, Filter, Rem..."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Satuan</Label>
              <Input {...register("unit")} placeholder="pcs, liter, set..." />
            </div>

            <div className="space-y-1.5">
              <Label>Harga Beli (Rp) *</Label>
              <Input
                type="number"
                {...register("costPrice", { valueAsNumber: true })}
                placeholder="0"
                min={0}
              />
              {errors.costPrice && (
                <p className="text-xs text-destructive">
                  {errors.costPrice.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Harga Jual (Rp) *</Label>
              <Input
                type="number"
                {...register("sellingPrice", { valueAsNumber: true })}
                placeholder="0"
                min={0}
              />
              {errors.sellingPrice && (
                <p className="text-xs text-destructive">
                  {errors.sellingPrice.message}
                </p>
              )}
            </div>

            {/* Profit preview */}
            {(costPrice > 0 || sellingPrice > 0) && (
              <div className="col-span-2 bg-emerald-500/10 rounded-lg px-3 py-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Profit per unit:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Rp {profit.toLocaleString("id-ID")} ({margin}%)
                </span>
              </div>
            )}

            {isEdit ? (
              <div className="space-y-1.5">
                <Label>Stok</Label>
                <p className="text-xs text-muted-foreground">
                  Sekarang {product.stock} {product.unit}. Ubah stok lewat
                  tombol + di daftar produk.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Stok Awal</Label>
                <Input
                  type="number"
                  {...register("stock", { valueAsNumber: true })}
                  placeholder="0"
                  min={0}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Stok Minimum</Label>
              <Input
                type="number"
                {...register("minimumStock", { valueAsNumber: true })}
                placeholder="5"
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
              {isEdit ? "Simpan" : "Tambah Produk"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
