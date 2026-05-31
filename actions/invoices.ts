"use server";

import { db } from "@/db";
import {
  invoices,
  invoiceItems,
  products,
  vehicles,
  stockMovements,
  reminders,
} from "@/db/schema";
import { eq, like, or, desc, count, sql, and, gte, lte } from "drizzle-orm";
import { invoiceSchema, type InvoiceFormData } from "@/schemas";
import { requireAuth } from "@/lib/auth-server";
import { generateInvoiceNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import type {
  ApiResponse,
  Invoice,
  PaginatedResponse,
  PaymentStatus,
} from "@/types";
import { nanoid } from "@/lib/nanoid";

export async function getInvoices(
  page = 1,
  pageSize = 10,
  search = "",
  status?: PaymentStatus,
  dateFrom?: Date,
  dateTo?: Date,
): Promise<PaginatedResponse<Invoice>> {
  await requireAuth();

  const offset = (page - 1) * pageSize;
  const conditions = [];

  if (search) {
    conditions.push(like(invoices.invoiceNumber, `%${search}%`));
  }
  if (status) {
    conditions.push(eq(invoices.paymentStatus, status));
  }
  if (dateFrom) {
    conditions.push(gte(invoices.createdAt, dateFrom));
  }
  if (dateTo) {
    conditions.push(lte(invoices.createdAt, dateTo));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, totalResult] = await Promise.all([
    db.query.invoices.findMany({
      where: whereClause,
      orderBy: [desc(invoices.createdAt)],
      limit: pageSize,
      offset,
      with: {
        customer: true,
        vehicle: true,
        items: true,
      },
    }),
    db.select({ count: count() }).from(invoices).where(whereClause),
  ]);

  const total = totalResult[0]?.count ?? 0;
  return {
    data: data as Invoice[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getInvoiceById(id: string): Promise<Invoice | null> {
  await requireAuth();

  const invoice = await db.query.invoices.findFirst({
    where: eq(invoices.id, id),
    with: {
      customer: true,
      vehicle: true,
      items: {
        with: { product: true, service: true },
      },
    },
  });

  return invoice as Invoice | null;
}

export async function createInvoice(
  data: InvoiceFormData,
): Promise<ApiResponse<Invoice>> {
  await requireAuth();

  try {
    const validated = invoiceSchema.parse(data);

    const subtotal = validated.items.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = validated.discount || 0;
    const taxAmount = Math.round(
      (subtotal - discountAmount) * (validated.tax / 100),
    );
    const total = subtotal - discountAmount + taxAmount;
    const remaining = total - (validated.paidAmount || 0);

    const invoiceNumber = generateInvoiceNumber();

    const invoiceId = nanoid();

    await db.transaction(async (tx) => {
      await tx.insert(invoices).values({
        id: invoiceId,
        invoiceNumber,
        customerId: validated.customerId,
        vehicleId: validated.vehicleId,
        subtotal: subtotal.toString(),
        discount: discountAmount.toString(),
        tax: taxAmount.toString(),
        total: total.toString(),
        paymentStatus: validated.paymentStatus,
        paidAmount: (validated.paidAmount || 0).toString(),
        remainingAmount: remaining.toString(),
        notes: validated.notes || null,
        mechanicName: validated.mechanicName || null,
      });

      // Now invoiceId is guaranteed to be correct for the items
      for (const item of validated.items) {
        await tx.insert(invoiceItems).values({
          id: nanoid(), // Ensure item has its own unique ID too
          invoiceId, // This links it to the invoice above
          itemType: item.itemType,
          productId: item.productId || null,
          serviceId: item.serviceId || null,
          itemName: item.itemName,
          quantity: item.quantity,
          price: item.price.toString(),
          costPrice: item.costPrice.toString(),
          total: item.total.toString(),
        });

        // Deduct stock for products
        if (item.itemType === "product" && item.productId) {
          const product = await tx.query.products.findFirst({
            where: eq(products.id, item.productId),
          });

          if (product) {
            const newStock = product.stock - item.quantity;
            await tx
              .update(products)
              .set({ stock: newStock, updatedAt: new Date() })
              .where(eq(products.id, item.productId));

            await tx.insert(stockMovements).values({
              id: nanoid(), // Add ID for stock movement if required by schema
              productId: item.productId,
              movementType: "out",
              quantity: item.quantity,
              previousStock: product.stock,
              currentStock: newStock,
              notes: `Invoice ${invoiceNumber}`,
              invoiceId,
            });
          }
        }
      }

      // Update vehicle last service date
      await tx
        .update(vehicles)
        .set({ lastServiceDate: new Date(), updatedAt: new Date() })
        .where(eq(vehicles.id, validated.vehicleId));
    });

    revalidatePath("/invoices");
    revalidatePath("/dashboard");
    return {
      success: true,
      message: `Invoice ${invoiceNumber} berhasil dibuat`,
    };
  } catch (error) {
    console.error("Create invoice error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal membuat invoice",
    };
  }
}

export async function updatePaymentStatus(
  id: string,
  paymentStatus: PaymentStatus,
  paidAmount: number,
): Promise<ApiResponse> {
  await requireAuth();

  try {
    const invoice = await db.query.invoices.findFirst({
      where: eq(invoices.id, id),
    });
    if (!invoice) return { success: false, error: "Invoice tidak ditemukan" };

    const total = parseFloat(invoice.total);
    const remaining = total - paidAmount;

    await db
      .update(invoices)
      .set({
        paymentStatus,
        paidAmount: paidAmount.toString(),
        remainingAmount: remaining.toString(),
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id));

    // Close related unpaid reminder if fully paid
    if (paymentStatus === "paid") {
      await db
        .update(reminders)
        .set({ status: "done", updatedAt: new Date() })
        .where(
          and(
            eq(reminders.invoiceId, id),
            eq(reminders.reminderType, "unpaid_invoice"),
          ),
        );
    }

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${id}`);
    revalidatePath("/dashboard");
    return { success: true, message: "Status pembayaran berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: "Gagal memperbarui status pembayaran" };
  }
}

export async function deleteInvoice(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.transaction(async (tx) => {
      // 1. Delete related invoice items first
      await tx.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));

      // 2. Delete related stock movements (if any)
      await tx.delete(stockMovements).where(eq(stockMovements.invoiceId, id));

      // 3. Delete related reminders (if any)
      await tx.delete(reminders).where(eq(reminders.invoiceId, id));

      // 4. Finally delete the invoice itself
      await tx.delete(invoices).where(eq(invoices.id, id));
    });

    revalidatePath("/invoices");
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Invoice dan data terkait berhasil dihapus",
    };
  } catch (error) {
    console.error("Delete invoice error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal menghapus invoice",
    };
  }
}

export async function getDashboardStats() {
  await requireAuth();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [todayInvoices, monthInvoices, unpaidCount] = await Promise.all([
    db.query.invoices.findMany({
      where: and(
        gte(invoices.createdAt, today),
        lte(invoices.createdAt, tomorrow),
      ),
      with: { items: true },
    }),
    db.query.invoices.findMany({
      where: gte(invoices.createdAt, firstOfMonth),
      with: { items: true },
    }),
    db
      .select({ count: count() })
      .from(invoices)
      .where(eq(invoices.paymentStatus, "unpaid")),
  ]);

  const calcRevenue = (invs: typeof todayInvoices) =>
    invs.reduce((s, i) => s + parseFloat(i.paidAmount || "0"), 0);

  const calcProfit = (invs: typeof todayInvoices) =>
    invs.reduce(
      (s, i) =>
        s +
        i.items.reduce(
          (is, item) =>
            is +
            (parseFloat(item.price) - parseFloat(item.costPrice)) *
              item.quantity,
          0,
        ),
      0,
    );

  return {
    todayTransactions: todayInvoices.length,
    todayRevenue: calcRevenue(todayInvoices),
    todayProfit: calcProfit(todayInvoices),
    monthlyRevenue: calcRevenue(monthInvoices),
    monthlyProfit: calcProfit(monthInvoices),
    unpaidInvoices: unpaidCount[0]?.count ?? 0,
    monthlyTransactions: monthInvoices.length,
  };
}

export async function getRevenueChartData(days = 30) {
  await requireAuth();

  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const data = await db.query.invoices.findMany({
    where: gte(invoices.createdAt, from),
    with: { items: true },
    orderBy: [invoices.createdAt],
  });

  // Group by date
  const grouped: Record<
    string,
    { revenue: number; profit: number; transactions: number }
  > = {};

  for (const inv of data) {
    const date = inv.createdAt.toISOString().split("T")[0];
    if (!grouped[date])
      grouped[date] = { revenue: 0, profit: 0, transactions: 0 };
    grouped[date].revenue += parseFloat(inv.paidAmount || "0");
    grouped[date].profit += inv.items.reduce(
      (s, item) =>
        s +
        (parseFloat(item.price) - parseFloat(item.costPrice)) * item.quantity,
      0,
    );
    grouped[date].transactions += 1;
  }

  return Object.entries(grouped).map(([date, vals]) => ({ date, ...vals }));
}

export async function getRecentInvoices(limit = 5) {
  await requireAuth();

  return db.query.invoices.findMany({
    orderBy: [desc(invoices.createdAt)],
    limit,
    with: { customer: true, vehicle: true },
  });
}
