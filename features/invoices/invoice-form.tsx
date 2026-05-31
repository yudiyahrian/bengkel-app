"use client";

import { useState, useEffect } from "react"; // Added useEffect
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  type InvoiceFormItem,
  invoiceSchema,
  type InvoiceFormData,
} from "@/schemas";
import { createInvoice } from "@/actions/invoices";
import { getVehiclesByCustomer } from "@/actions/vehicles";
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
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Package, Wrench, Loader2, Search } from "lucide-react";
import type { Product, Service, Customer, Vehicle } from "@/types";
import { nanoid } from "@/lib/nanoid";

interface InvoiceFormProps {
  products: Product[];
  services: Service[];
  customers: Customer[];
}

export function InvoiceForm({
  products,
  services,
  customers,
}: InvoiceFormProps) {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [items, setItems] = useState<InvoiceFormItem[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Added Generic <InvoiceFormData> to useForm
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      customerId: "",
      vehicleId: "",
      items: [],
      discount: 0,
      tax: 0,
      paymentStatus: "unpaid",
      paidAmount: undefined,
      notes: "",
      mechanicName: "",
    },
  });

  // 2. IMPORTANT: Sync local items state to form state so validation passes
  useEffect(() => {
    setValue("items", items, { shouldValidate: true });
  }, [items, setValue]);

  const discount = watch("discount") || 0;
  const tax = watch("tax") || 0;
  const paymentStatus = watch("paymentStatus");
  const paidAmount = watch("paidAmount") || 0;

  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const discountAmount = Number(discount) || 0;
  const taxAmount = Math.round(
    (subtotal - discountAmount) * ((Number(tax) || 0) / 100),
  );
  const total = subtotal - discountAmount + taxAmount;
  const remaining = total - (Number(paidAmount) || 0);

  const handleCustomerChange = async (customerId: string) => {
    setValue("customerId", customerId);
    setValue("vehicleId", "");
    if (customerId) {
      const vList = await getVehiclesByCustomer(customerId);
      setVehicles(vList as Vehicle[]);
    } else {
      setVehicles([]);
    }
  };

  const addProduct = (product: Product) => {
    const existing = items.find((i) => i.productId === product.id);
    const currentQty = existing ? existing.quantity : 0;

    // Validation: Check if stock is enough
    if (currentQty + 1 > product.stock) {
      toast.error(`Stok tidak mencukupi. Stok tersedia: ${product.stock}`);
      return;
    }

    if (existing) {
      setItems((prev) =>
        prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                quantity: i.quantity + 1,
                total: (i.quantity + 1) * i.price,
              }
            : i,
        ),
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: nanoid(),
          itemType: "product",
          productId: product.id,
          itemName: product.name,
          quantity: 1,
          price: parseFloat(product.sellingPrice),
          costPrice: parseFloat(product.costPrice),
          total: parseFloat(product.sellingPrice),
        },
      ]);
    }
  };

  const addService = (service: Service) => {
    setItems((prev) => [
      ...prev,
      {
        id: nanoid(),
        itemType: "service",
        serviceId: service.id,
        itemName: service.name,
        quantity: 1,
        price: parseFloat(service.servicePrice),
        costPrice: 0,
        total: parseFloat(service.servicePrice),
      },
    ]);
  };

  const updateQty = (id: string, qty: number) => {
    if (qty < 1) return;

    const item = items.find((i) => i.id === id);

    // Validation: Only for products
    if (item?.itemType === "product") {
      const product = products.find((p) => p.id === item.productId);
      if (product && qty > product.stock) {
        toast.error(`Stok terbatas. Maksimal pembelian: ${product.stock}`);
        return;
      }
    }

    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantity: qty, total: qty * i.price } : i,
      ),
    );
  };

  const updatePrice = (id: string, price: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, price, total: i.quantity * price } : i,
      ),
    );
  };

  const removeItem = (id: string) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const onSubmit = async (data: InvoiceFormData) => {
    // Validation is handled by Resolver now, but safety check remains
    if (items.length === 0) {
      toast.error("Tambahkan minimal 1 item");
      return;
    }
    setIsSubmitting(true);
    try {
      // Use 'data' which now includes synced items
      const result = await createInvoice(data);
      if (result.success) {
        toast.success(result.message);
        router.push("/invoices");
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phoneNumber.includes(customerSearch),
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-card rounded-xl border border-border p-5 space-y-4">
            <h3 className="font-semibold text-sm text-foreground">
              Pelanggan & Kendaraan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Pelanggan *</Label>
                <Controller
                  name="customerId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      onValueChange={handleCustomerChange}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih pelanggan..." />
                      </SelectTrigger>
                      <SelectContent>
                        <div className="p-2">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <input
                              placeholder="Cari pelanggan..."
                              value={customerSearch}
                              onChange={(e) =>
                                setCustomerSearch(e.target.value)
                              }
                              className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted rounded-md outline-none"
                            />
                          </div>
                        </div>
                        {filteredCustomers.map((c) => (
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

              <div className="space-y-1.5">
                <Label>Kendaraan *</Label>
                <Controller
                  name="vehicleId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={vehicles.length === 0}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            vehicles.length === 0
                              ? "Pilih pelanggan dulu"
                              : "Pilih kendaraan..."
                          }
                        />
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
                {errors.vehicleId && (
                  <p className="text-xs text-destructive">
                    {errors.vehicleId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Mekanik *</Label>
                <Input
                  {...register("mechanicName")}
                  placeholder="Nama mekanik..."
                />
                {errors.mechanicName && (
                  <p className="text-xs text-destructive">
                    {errors.mechanicName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Catatan</Label>
                <Input
                  {...register("notes")}
                  placeholder="Catatan tambahan..."
                />
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border p-5 space-y-4">
            <h3 className="font-semibold text-sm text-foreground">
              Pilih Produk / Layanan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Produk / Sparepart
                </p>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addProduct(p)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-border hover:border-primary/50 hover:bg-accent/50 transition-all text-left text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground text-xs truncate">
                          {p.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Stok: {p.stock} {p.unit}
                        </p>
                      </div>
                      <div className="text-right ml-2 flex-shrink-0">
                        <p className="text-xs font-semibold text-primary">
                          {formatCurrency(p.sellingPrice)}
                        </p>
                        <Plus className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" /> Layanan / Jasa
                </p>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {services.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => addService(s)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-border hover:border-primary/50 hover:bg-accent/50 transition-all text-left text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground text-xs truncate">
                          {s.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {s.category || "Umum"}
                        </p>
                      </div>
                      <div className="text-right ml-2 flex-shrink-0">
                        <p className="text-xs font-semibold text-primary">
                          {formatCurrency(s.servicePrice)}
                        </p>
                        <Plus className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border">
              <h3 className="font-semibold text-sm">Item Invoice</h3>
              <span className="text-xs text-muted-foreground">
                {items.length} item
              </span>
            </div>
            {items.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">
                Belum ada item. Pilih produk atau layanan di atas.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3 flex items-center gap-3"
                  >
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${item.itemType === "product" ? "bg-blue-500/10" : "bg-purple-500/10"}`}
                    >
                      {item.itemType === "product" ? (
                        <Package className="w-3.5 h-3.5 text-blue-500" />
                      ) : (
                        <Wrench className="w-3.5 h-3.5 text-purple-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {item.itemName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) =>
                          updateQty(item.id, parseInt(e.target.value) || 1)
                        }
                        className="w-16 h-7 text-xs text-center"
                        min={1}
                        max={
                          item.itemType === "product"
                            ? products.find((p) => p.id === item.productId)
                                ?.stock
                            : undefined
                        }
                      />
                      <span className="text-xs text-muted-foreground">×</span>
                      <Input
                        type="number"
                        value={item.price}
                        onChange={(e) =>
                          updatePrice(item.id, parseFloat(e.target.value) || 0)
                        }
                        className="w-28 h-7 text-xs"
                        min={0}
                      />
                      <span className="text-sm font-semibold w-28 text-right">
                        {formatCurrency(item.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {errors.items && (
              <p className="px-5 py-2 text-xs text-destructive">
                {errors.items.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-card rounded-xl border border-border p-5 space-y-4 sticky top-20">
            <h3 className="font-semibold text-sm text-foreground">
              Ringkasan Pembayaran
            </h3>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Diskon (Rp)</Label>
                <Input
                  type="number"
                  {...register("discount", { valueAsNumber: true })}
                  placeholder="0"
                  min={0}
                  className="h-8 text-sm"
                />
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Diskon</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs">Pajak (%)</Label>
                <Input
                  type="number"
                  {...register("tax", { valueAsNumber: true })}
                  placeholder="0"
                  min={0}
                  max={100}
                  className="h-8 text-sm"
                />
              </div>

              {taxAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Pajak ({tax}%)</span>
                  <span>+{formatCurrency(taxAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-base font-bold border-t border-border pt-3">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Status Pembayaran</Label>
                <Controller
                  name="paymentStatus"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unpaid">Belum Bayar</SelectItem>
                        <SelectItem value="dp">DP / Bayar Sebagian</SelectItem>
                        <SelectItem value="paid">Lunas</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {(paymentStatus === "dp" || paymentStatus === "paid") && (
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {paymentStatus === "paid"
                      ? "Jumlah Dibayar (Rp)"
                      : "Uang Muka / DP (Rp)"}
                  </Label>
                  <Input
                    type="number"
                    {...register("paidAmount", { valueAsNumber: true })}
                    placeholder={
                      paymentStatus === "paid" ? total.toString() : "0"
                    }
                    min={0}
                    className="h-8 text-sm"
                  />
                  {errors.paidAmount && (
                    <p className="text-xs text-destructive">
                      Masukan jumlah yang dibayar
                    </p>
                  )}
                </div>
              )}

              {paymentStatus === "dp" && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Sisa</span>
                  <span className="font-semibold text-amber-600">
                    {formatCurrency(Math.max(0, remaining))}
                  </span>
                </div>
              )}

              {paymentStatus === "paid" && (
                <div className="bg-emerald-500/10 rounded-lg p-2.5 text-center">
                  <p className="text-xs font-medium text-emerald-600">
                    Pembayaran Lunas ✓
                  </p>
                </div>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Buat Invoice
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => router.push("/invoices")}
            >
              Batal
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
