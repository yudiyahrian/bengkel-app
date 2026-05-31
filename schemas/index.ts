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
  phoneNumber: z.string().min(9, "Nomor telepon tidak valid").max(15),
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

export const invoiceItemSchema = z.object({
  id: z.string(),
  itemType: z.enum(["product", "service"]),
  productId: z.string().optional(),
  serviceId: z.string().optional(),
  itemName: z.string().min(1, "Nama item wajib diisi"),
  quantity: z.number().int().min(1),
  price: z.number().min(0),
  costPrice: z.number().min(0),
  total: z.number().min(0),
});

export type InvoiceFormItem = z.infer<typeof invoiceItemSchema>;

export const invoiceSchema = z.object({
  customerId: z.string().min(1, "Pilih pelanggan"),
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  items: z.array(invoiceItemSchema).min(1, "Tambahkan minimal 1 item"),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).max(100).default(0),
  paymentStatus: z.enum(["unpaid", "dp", "paid"]),
  paidAmount: z.number().min(0).default(0),
  notes: z.string().optional(),
  mechanicName: z.string().min(1, "Masukan nama mekanik"),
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

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  movementType: z.enum(["in", "out", "adjustment"]),
  quantity: z.number().int().min(1),
  notes: z.string().optional(),
});

export type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>;
