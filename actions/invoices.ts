"use server";

import { db, type Transaction } from "@/db";
import {
  invoices,
  invoiceItems,
  onlinePayments,
  products,
  services,
  vehicles,
  stockMovements,
  reminders,
} from "@/db/schema";
import { eq, like, desc, count, sum, and, gte, lte, inArray } from "drizzle-orm";
import { invoiceSchema, paymentSchema, type InvoiceFormData } from "@/schemas";
import { ADMIN_ONLY, isAdmin, requireAuth } from "@/lib/auth-server";
import { UserError, errorMessage, isDuplicate } from "@/lib/errors";
import { chosenPayment } from "@/lib/payment";
import { closeLinks, closeUnpaidReminders, retireLinks } from "@/lib/xendit";
import {
  dayOf,
  formatCurrency,
  generateInvoiceNumber,
  invoiceProfit,
} from "@/lib/utils";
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
  const session = await requireAuth();

  const invoice = await db.query.invoices.findFirst({
    where: eq(invoices.id, id),
    with: {
      customer: true,
      vehicle: true,
      items: isAdmin(session) ? true : { columns: { costPrice: false } },
      onlinePayments: {
        where: eq(onlinePayments.status, "paid"),
        orderBy: [onlinePayments.paidAt],
      },
    },
  });

  return invoice as Invoice | null;
}

/** Changes the stock of a product and writes it into its history. The product has to be locked before. */
async function moveStock(
  tx: Transaction,
  product: { id: string; stock: number },
  change: number,
  notes: string,
  invoiceId: string | null,
) {
  const currentStock = product.stock + change;
  await tx
    .update(products)
    .set({ stock: currentStock, updatedAt: new Date() })
    .where(eq(products.id, product.id));
  await tx.insert(stockMovements).values({
    id: nanoid(),
    productId: product.id,
    movementType: change < 0 ? "out" : "in",
    quantity: Math.abs(change),
    previousStock: product.stock,
    currentStock,
    notes,
    invoiceId,
  });
  product.stock = currentStock;
}

// Always in the same order, so that two transactions never wait for each other
const lockProducts = (tx: Transaction, ids: string[]) =>
  tx
    .select()
    .from(products)
    .where(inArray(products.id, ids))
    .orderBy(products.id)
    .for("update");

export async function createInvoice(
  data: InvoiceFormData,
): Promise<ApiResponse> {
  await requireAuth();

  try {
    const form = invoiceSchema.parse(data);
    const invoiceId = nanoid();
    let invoiceNumber = generateInvoiceNumber();

    await db.transaction(async (tx) => {
      const [vehicle] = await tx
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(
          and(
            eq(vehicles.id, form.vehicleId),
            eq(vehicles.customerId, form.customerId),
          ),
        )
        .for("update");
      if (!vehicle) {
        throw new UserError("Kendaraan ini bukan milik pelanggan yang dipilih");
      }

      // Locked until the end: two sales at the same time cannot take the same last piece
      const stock = await lockProducts(
        tx,
        form.items.flatMap((item) => item.productId ?? []),
      );
      const offered = await tx
        .select()
        .from(services)
        .where(
          inArray(
            services.id,
            form.items.flatMap((item) => item.serviceId ?? []),
          ),
        );

      // The browser only says what, how many and for which price. Names, cost
      // prices and all sums are worked out here.
      const lines = form.items.map((item) => {
        const product = stock.find((p) => p.id === item.productId);
        const service = offered.find((s) => s.id === item.serviceId);
        const source = item.itemType === "product" ? product : service;
        if (!source) {
          throw new UserError(
            "Salah satu item sudah tidak ada. Muat ulang halaman ini.",
          );
        }
        const price = Math.round(item.price);
        return {
          id: nanoid(),
          invoiceId,
          itemType: item.itemType,
          productId: item.itemType === "product" ? source.id : null,
          serviceId: item.itemType === "service" ? source.id : null,
          itemName: source.name,
          quantity: item.quantity,
          price: price.toString(),
          costPrice: "costPrice" in source ? source.costPrice : "0",
          total: (price * item.quantity).toString(),
        };
      });

      const subtotal = lines.reduce((sum, line) => sum + Number(line.total), 0);
      const discount = Math.round(form.discount);
      if (discount > subtotal) {
        throw new UserError("Diskon lebih besar dari subtotal");
      }
      const tax = Math.round((subtotal - discount) * (form.tax / 100));
      const total = subtotal - discount + tax;
      const payment = chosenPayment(
        total,
        form.paymentStatus,
        Math.round(form.paidAmount),
      );

      for (let attempt = 1; ; attempt++) {
        try {
          await tx.insert(invoices).values({
            id: invoiceId,
            invoiceNumber,
            customerId: form.customerId,
            vehicleId: form.vehicleId,
            subtotal: subtotal.toString(),
            discount: discount.toString(),
            tax: tax.toString(),
            total: total.toString(),
            ...payment,
            notes: form.notes || null,
            mechanicName: form.mechanicName || null,
          });
          break;
        } catch (error) {
          // Its last four digits are random, so on a busy day a number can come up twice
          if (!isDuplicate(error) || attempt === 5) throw error;
          invoiceNumber = generateInvoiceNumber();
        }
      }
      await tx.insert(invoiceItems).values(lines);

      for (const line of lines) {
        const product = stock.find((p) => p.id === line.productId);
        if (!product) continue;
        if (line.quantity > product.stock) {
          throw new UserError(
            `Stok ${product.name} tidak cukup. Tersisa ${product.stock} ${product.unit ?? ""}`.trim(),
          );
        }
        await moveStock(
          tx,
          product,
          -line.quantity,
          `Invoice ${invoiceNumber}`,
          invoiceId,
        );
      }

      // Update vehicle last service date
      await tx
        .update(vehicles)
        .set({ lastServiceDate: new Date(), updatedAt: new Date() })
        .where(eq(vehicles.id, form.vehicleId));
    });

    revalidatePath("/invoices");
    revalidatePath("/dashboard");
    return {
      success: true,
      message: `Invoice ${invoiceNumber} berhasil dibuat`,
    };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(error, "Gagal membuat invoice"),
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
    const form = paymentSchema.parse({ paymentStatus, paidAmount });

    const retired = await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select()
        .from(invoices)
        .where(eq(invoices.id, id))
        .for("update");
      if (!invoice) throw new UserError("Invoice tidak ditemukan");

      const payment = chosenPayment(
        Number(invoice.total),
        form.paymentStatus,
        form.paidAmount,
      );

      // The page can be older than an online payment, which must not get lost
      const [{ online }] = await tx
        .select({ online: sum(onlinePayments.paidAmount) })
        .from(onlinePayments)
        .where(
          and(
            eq(onlinePayments.invoiceId, id),
            eq(onlinePayments.status, "paid"),
          ),
        );
      if (Number(payment.paidAmount) < Number(online)) {
        throw new UserError(
          `${formatCurrency(Number(online))} sudah dibayar online. Muat ulang halaman ini.`,
        );
      }

      await tx
        .update(invoices)
        .set({ ...payment, updatedAt: new Date() })
        .where(eq(invoices.id, id));

      if (payment.paymentStatus === "paid") await closeUnpaidReminders(tx, id);
      return retireLinks(tx, id, Number(payment.remainingAmount));
    });
    closeLinks(retired);

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${id}`);
    revalidatePath("/dashboard");
    return { success: true, message: "Status pembayaran berhasil diperbarui" };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(error, "Gagal memperbarui status pembayaran"),
    };
  }
}

export async function deleteInvoice(id: string): Promise<ApiResponse> {
  const session = await requireAuth();
  if (!isAdmin(session)) return ADMIN_ONLY;

  try {
    const retired = await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select()
        .from(invoices)
        .where(eq(invoices.id, id))
        .for("update");
      if (!invoice) throw new UserError("Invoice tidak ditemukan");
      const links = await retireLinks(tx, id);

      // 1. What was sold goes back on the shelf
      const items = await tx
        .select()
        .from(invoiceItems)
        .where(eq(invoiceItems.invoiceId, id));
      const stock = await lockProducts(
        tx,
        items.flatMap((item) => item.productId ?? []),
      );
      for (const product of stock) {
        const sold = items
          .filter((item) => item.productId === product.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        const notes = `Invoice ${invoice.invoiceNumber} dihapus`;
        await moveStock(tx, product, sold, notes, null);
      }

      // 2. The stock history stays, but it cannot point to a deleted invoice
      await tx
        .update(stockMovements)
        .set({ invoiceId: null })
        .where(eq(stockMovements.invoiceId, id));

      // 3. Delete related reminders and items, and finally the invoice itself
      await tx.delete(reminders).where(eq(reminders.invoiceId, id));
      await tx.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
      await tx.delete(invoices).where(eq(invoices.id, id));
      return links;
    });
    closeLinks(retired);

    revalidatePath("/invoices");
    revalidatePath("/dashboard");
    return {
      success: true,
      message: "Invoice berhasil dihapus dan stoknya dikembalikan",
    };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(error, "Gagal menghapus invoice"),
    };
  }
}

export async function getDashboardStats() {
  const admin = isAdmin(await requireAuth());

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

  // Only the admin sees what the workshop earns
  const calcProfit = (invs: typeof todayInvoices) =>
    admin ? invs.reduce((s, i) => s + invoiceProfit(i), 0) : null;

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
  const admin = isAdmin(await requireAuth());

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
    const date = dayOf(inv.createdAt);
    if (!grouped[date])
      grouped[date] = { revenue: 0, profit: 0, transactions: 0 };
    grouped[date].revenue += parseFloat(inv.paidAmount || "0");
    grouped[date].profit += invoiceProfit(inv);
    grouped[date].transactions += 1;
  }

  return Object.entries(grouped).map(([date, vals]) => ({
    date,
    ...vals,
    profit: admin ? vals.profit : null,
  }));
}

export async function getRecentInvoices(limit = 5) {
  await requireAuth();

  return db.query.invoices.findMany({
    orderBy: [desc(invoices.createdAt)],
    limit,
    with: { customer: true, vehicle: true },
  });
}
