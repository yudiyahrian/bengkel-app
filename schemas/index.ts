import { z } from "zod";

// ─── Auth Schemas ─────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["admin", "cashier"]).default("cashier"),
});

// ─── Customer Schemas ─────────────────────────────────────────────────────────

export const customerSchema = z.object({
  fullName: z.string().min(2, "Nama lengkap minimal 2 karakter"),
  phoneNumber: z
    .string()
    .min(9, "Nomor telepon tidak valid")
    .max(15, "Nomor telepon tidak valid"),
  address: z.string().optional(),
  email: z.email("Email tidak valid").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

// ─── Vehicle Schemas ──────────────────────────────────────────────────────────

export const vehicleSchema = z.object({
  customerId: z.string().min(1, "Pilih pelanggan"),
  plateNumber: z.string().min(4, "Nomor plat tidak valid").toUpperCase(),
  brand: z.string().min(1, "Merek tidak boleh kosong"),
  model: z.string().min(1, "Model tidak boleh kosong"),
  year: z
    .number()
    .int()
    .min(1950)
    .max(new Date().getFullYear() + 1)
    .optional()
    .nullable(),
  color: z.string().optional(),
  mileage: z.number().int().min(0).optional().nullable(),
});

export type VehicleFormData = z.infer<typeof vehicleSchema>;

// ─── Product Schemas ──────────────────────────────────────────────────────────

export const productSchema = z.object({
  name: z.string().min(2, "Nama produk minimal 2 karakter"),
  category: z.string().optional(),
  costPrice: z.number().min(0, "Harga beli harus >= 0"),
  sellingPrice: z.number().min(0, "Harga jual harus >= 0"),
  stock: z.number().int().min(0),
  minimumStock: z.number().int().min(0),
  unit: z.string().default("pcs"),
});

export type ProductFormData = z.infer<typeof productSchema>;

// ─── Service Schemas ──────────────────────────────────────────────────────────

export const serviceSchema = z.object({
  name: z.string().min(2, "Nama servis minimal 2 karakter"),
  category: z.string().optional(),
  servicePrice: z.number().min(0, "Harga servis harus >= 0"),
  notes: z.string().optional(),
});

export type ServiceFormData = z.infer<typeof serviceSchema>;

// ─── Invoice Schemas ──────────────────────────────────────────────────────────

// The name, the cost price and the sums are not here: the server never takes
// them from the browser
export const invoiceItemSchema = z.object({
  id: z.string(),
  itemType: z.enum(["product", "service"]),
  productId: z.string().optional(),
  serviceId: z.string().optional(),
  quantity: z.number().int().min(1, "Jumlah minimal 1"),
  price: z.number().min(0, "Harga harus >= 0"),
});

/** An item in the form, with the name to show */
export type InvoiceFormItem = z.infer<typeof invoiceItemSchema> & {
  itemName: string;
};

export const paymentSchema = z.object({
  paymentStatus: z.enum(["unpaid", "dp", "paid"]),
  paidAmount: z.number().min(0, "Jumlah dibayar harus >= 0").default(0),
});

export const invoiceSchema = paymentSchema
  .extend({
    customerId: z.string().min(1, "Pilih pelanggan"),
    vehicleId: z.string().min(1, "Pilih kendaraan"),
    items: z.array(invoiceItemSchema).min(1, "Tambahkan minimal 1 item"),
    discount: z.number().min(0, "Diskon harus >= 0").default(0),
    tax: z
      .number()
      .min(0, "Pajak antara 0 dan 100")
      .max(100, "Pajak antara 0 dan 100")
      .default(0),
    notes: z.string().optional(),
    mechanicName: z.string().min(1, "Masukan nama mekanik"),
  })
  .refine((form) => form.paymentStatus !== "dp" || form.paidAmount > 0, {
    path: ["paidAmount"],
    message: "Masukkan jumlah yang dibayar",
  });

export type InvoiceFormData = z.infer<typeof invoiceSchema>;

// ─── Estimation Schemas ───────────────────────────────────────────────────────

export const estimationSchema = z.object({
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  issueName: z.string().min(2, "Nama masalah minimal 2 karakter"),
  issueDescription: z.string().optional(),
  estimatedCost: z.number().min(0).optional().nullable(),
  status: z.enum(["active", "in_progress", "solved"]).default("active"),
});

export type EstimationFormData = z.infer<typeof estimationSchema>;

// ─── Reminder Schemas ─────────────────────────────────────────────────────────

export const reminderSchema = z.object({
  customerId: z.string().min(1, "Pilih pelanggan"),
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  reminderType: z.enum([
    "oil_change",
    "periodic_service",
    "unpaid_invoice",
    "custom",
  ]),
  reminderDate: z.date(),
  message: z.string().optional(),
  invoiceId: z.string().optional().nullable(),
});

export type ReminderFormData = z.infer<typeof reminderSchema>;

// ─── Stock Movement Schema ────────────────────────────────────────────────────

export const stockAdjustmentSchema = z
  .object({
    productId: z.string().min(1),
    movementType: z.enum(["in", "out", "adjustment"]),
    quantity: z.number("Masukkan jumlah").int().min(0, "Jumlah minimal 0"),
    notes: z.string().optional(),
  })
  // A stock can be set to 0, but 0 pieces cannot come in or go out
  .refine((form) => form.movementType === "adjustment" || form.quantity > 0, {
    path: ["quantity"],
    message: "Jumlah minimal 1",
  });

export type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>;
