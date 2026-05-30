export type UserRole = "admin" | "cashier";
export type PaymentStatus = "unpaid" | "dp" | "paid";
export type ItemType = "product" | "service";
export type MovementType = "in" | "out" | "adjustment";
export type EstimationStatus = "active" | "in_progress" | "solved";
export type ReminderType = "oil_change" | "periodic_service" | "unpaid_invoice" | "custom";
export type ReminderStatus = "pending" | "sent" | "done" | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Customer {
  id: string;
  fullName: string;
  phoneNumber: string;
  address: string | null;
  email: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  vehicles?: Vehicle[];
  invoices?: Invoice[];
}

export interface Vehicle {
  id: string;
  customerId: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number | null;
  color: string | null;
  mileage: number | null;
  lastServiceDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  customer?: Customer;
  estimations?: VehicleEstimation[];
}

export interface Product {
  id: string;
  name: string;
  category: string | null;
  costPrice: string;
  sellingPrice: string;
  stock: number;
  minimumStock: number;
  unit: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Service {
  id: string;
  name: string;
  category: string | null;
  servicePrice: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  itemType: ItemType;
  productId: string | null;
  serviceId: string | null;
  itemName: string;
  quantity: number;
  price: string;
  costPrice: string;
  total: string;
  product?: Product;
  service?: Service;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  vehicleId: string;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paymentStatus: PaymentStatus;
  paidAmount: string;
  remainingAmount: string;
  notes: string | null;
  mechanicName: string | null;
  createdAt: Date;
  updatedAt: Date;
  customer?: Customer;
  vehicle?: Vehicle;
  items?: InvoiceItem[];
}

export interface VehicleEstimation {
  id: string;
  vehicleId: string;
  issueName: string;
  issueDescription: string | null;
  estimatedCost: string | null;
  status: EstimationStatus;
  solvedDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  vehicle?: Vehicle;
}

export interface Reminder {
  id: string;
  customerId: string;
  vehicleId: string;
  reminderType: ReminderType;
  reminderDate: Date;
  status: ReminderStatus;
  message: string | null;
  invoiceId: string | null;
  createdAt: Date;
  updatedAt: Date;
  customer?: Customer;
  vehicle?: Vehicle;
  invoice?: Invoice;
}

export interface StockMovement {
  id: string;
  productId: string;
  movementType: MovementType;
  quantity: number;
  previousStock: number;
  currentStock: number;
  notes: string | null;
  invoiceId: string | null;
  createdAt: Date;
  product?: Product;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ─── Dashboard Types ──────────────────────────────────────────────────────────

export interface DashboardStats {
  todayTransactions: number;
  todayRevenue: number;
  todayProfit: number;
  monthlyRevenue: number;
  monthlyProfit: number;
  unpaidInvoices: number;
  vehiclesInService: number;
}

export interface RevenueChartData {
  date: string;
  revenue: number;
  profit: number;
  transactions: number;
}

// ─── Form Types ───────────────────────────────────────────────────────────────

export interface InvoiceFormItem {
  id: string;
  itemType: ItemType;
  productId?: string;
  serviceId?: string;
  itemName: string;
  quantity: number;
  price: number;
  costPrice: number;
  total: number;
}

export interface InvoiceFormData {
  customerId: string;
  vehicleId: string;
  items: InvoiceFormItem[];
  discount: number;
  tax: number;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  notes?: string;
  mechanicName?: string;
}
