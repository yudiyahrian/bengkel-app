"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { estimationSchema, type EstimationFormData } from "@/schemas";
import {
  createEstimation,
  markEstimationSolved,
  deleteEstimation,
} from "@/actions/reminders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Check,
  Trash2,
  Clock,
  Loader2,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { VehicleEstimation } from "@/types";
import { Controller } from "react-hook-form";

interface EstimationSectionProps {
  vehicleId: string;
  activeEstimations: VehicleEstimation[];
  solvedEstimations: VehicleEstimation[];
}

const STATUS_CONFIG = {
  active: {
    label: "Aktif",
    color: "text-red-600 bg-red-500/10 border-red-200 dark:border-red-900",
  },
  in_progress: {
    label: "Dikerjakan",
    color:
      "text-amber-600 bg-amber-500/10 border-amber-200 dark:border-amber-900",
  },
  solved: {
    label: "Selesai",
    color:
      "text-emerald-600 bg-emerald-500/10 border-emerald-200 dark:border-emerald-900",
  },
};

export function EstimationSection({
  vehicleId,
  activeEstimations,
  solvedEstimations,
}: EstimationSectionProps) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [showSolved, setShowSolved] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(estimationSchema),
    defaultValues: {
      vehicleId,
      issueName: "",
      issueDescription: "",
      status: "active",
      estimatedCost: null,
    },
  });

  const onSubmit = async (data: EstimationFormData) => {
    setLoading(true);
    try {
      const result = await createEstimation(data);
      if (result.success) {
        toast.success(result.message);
        setAddOpen(false);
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

  const handleSolve = async (id: string) => {
    const result = await markEstimationSolved(id);
    if (result.success) {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.error);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteEstimation(id);
    if (result.success) {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.error);
  };

  return (
    <div className="space-y-4">
      {/* Active issues */}
      <div className="bg-card rounded-xl border border-border">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <h3 className="font-semibold text-sm">
              Masalah Aktif ({activeEstimations.length})
            </h3>
          </div>
          <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Tambah Masalah
          </Button>
        </div>

        {activeEstimations.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500/50" />
            Tidak ada masalah aktif
          </div>
        ) : (
          <div className="divide-y divide-border">
            {activeEstimations.map((est) => (
              <div key={est.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_CONFIG[est.status].color}`}
                      >
                        {STATUS_CONFIG[est.status].label}
                      </span>
                      <p className="font-semibold text-sm">{est.issueName}</p>
                    </div>
                    {est.issueDescription && (
                      <p className="text-xs text-muted-foreground mb-1">
                        {est.issueDescription}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatDate(est.createdAt)}</span>
                      {est.estimatedCost && (
                        <span className="text-amber-600 font-medium">
                          Est: {formatCurrency(est.estimatedCost)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                      onClick={() => handleSolve(est.id)}
                    >
                      <Check className="w-3.5 h-3.5 mr-1" /> Selesai
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(est.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Solved issues (collapsible) */}
      {solvedEstimations.length > 0 && (
        <div className="bg-card rounded-xl border border-border">
          <button
            className="w-full flex items-center justify-between px-5 py-3 border-b border-border hover:bg-muted/30 transition-colors"
            onClick={() => setShowSolved(!showSolved)}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <h3 className="font-semibold text-sm">
                Masalah Selesai ({solvedEstimations.length})
              </h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {showSolved ? "Sembunyikan" : "Tampilkan"}
            </span>
          </button>

          {showSolved && (
            <div className="divide-y divide-border">
              {solvedEstimations.map((est) => (
                <div key={est.id} className="px-5 py-3 opacity-70">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium line-through text-muted-foreground">
                        {est.issueName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Selesai: {formatDate(est.solvedDate)} · Dilaporkan:{" "}
                        {formatDate(est.createdAt)}
                      </p>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add estimation dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Tambah Masalah / Estimasi</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <input type="hidden" {...register("vehicleId")} />

            <div className="space-y-1.5">
              <Label>Nama Masalah *</Label>
              <Input
                {...register("issueName")}
                placeholder="Radiator bocor, Rem blong..."
              />
              {errors.issueName && (
                <p className="text-xs text-destructive">
                  {errors.issueName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Deskripsi</Label>
              <Textarea
                {...register("issueDescription")}
                placeholder="Keterangan lebih detail..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Aktif</SelectItem>
                        <SelectItem value="in_progress">Dikerjakan</SelectItem>
                        <SelectItem value="solved">Selesai</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Estimasi Biaya (Rp)</Label>
                <Input
                  type="number"
                  {...register("estimatedCost", {
                    setValueAs: (value) => (value ? Number(value) : null),
                  })}
                  placeholder="0"
                  min={0}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                disabled={loading}
              >
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Tambah Masalah
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
