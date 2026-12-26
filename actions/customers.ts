"use server";

import { db } from "@/db";
import { customers, vehicles, invoices } from "@/db/schema";
import { eq, like, or, desc, count, sql } from "drizzle-orm";
import { customerSchema, type CustomerFormData } from "@/schemas";
import { requireAuth } from "@/lib/auth-server";
import { errorMessage } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import type {
  ApiResponse,
  PaginatedResponse,
  Customer,
  CustomerChoice,
} from "@/types";

export async function getCustomers(
  page = 1,
  pageSize = 10,
  search = ""
): Promise<PaginatedResponse<Customer>> {
  await requireAuth();

  const offset = (page - 1) * pageSize;
  const whereClause = search
    ? or(
        like(customers.fullName, `%${search}%`),
        like(customers.phoneNumber, `%${search}%`),
        like(customers.email, `%${search}%`)
      )
    : undefined;

  const [data, totalResult] = await Promise.all([
    db.query.customers.findMany({
      where: whereClause,
      orderBy: [desc(customers.createdAt)],
      limit: pageSize,
      offset,
    }),
    db
      .select({ count: count() })
      .from(customers)
      .where(whereClause),
  ]);

  const total = totalResult[0]?.count ?? 0;

  return {
    data: data as Customer[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  await requireAuth();

  const customer = await db.query.customers.findFirst({
    where: eq(customers.id, id),
    with: {
      vehicles: {
        orderBy: [desc(vehicles.createdAt)],
      },
    },
  });

  return customer as Customer | null;
}

export async function getCustomerWithFullHistory(id: string) {
  await requireAuth();

  const customer = await db.query.customers.findFirst({
    where: eq(customers.id, id),
    with: {
      vehicles: {
        with: {
          estimations: true,
        },
        orderBy: [desc(vehicles.createdAt)],
      },
      invoices: {
        with: {
          vehicle: true,
        },
        orderBy: [desc(invoices.createdAt)],
        limit: 20,
      },
    },
  });

  return customer;
}

export async function createCustomer(
  data: CustomerFormData
): Promise<ApiResponse<Customer>> {
  await requireAuth();

  try {
    const validated = customerSchema.parse(data);

    const [result] = await db.insert(customers).values({
      fullName: validated.fullName,
      phoneNumber: validated.phoneNumber,
      address: validated.address || null,
      email: validated.email || null,
      notes: validated.notes || null,
    });

    const newCustomer = await db.query.customers.findFirst({
      where: eq(customers.id, result.insertId as unknown as string),
    });

    revalidatePath("/customers");
    return { success: true, data: newCustomer as Customer, message: "Pelanggan berhasil ditambahkan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal menambahkan pelanggan") };
  }
}

export async function updateCustomer(
  id: string,
  data: CustomerFormData
): Promise<ApiResponse<Customer>> {
  await requireAuth();

  try {
    const validated = customerSchema.parse(data);

    await db.update(customers).set({
      fullName: validated.fullName,
      phoneNumber: validated.phoneNumber,
      address: validated.address || null,
      email: validated.email || null,
      notes: validated.notes || null,
      updatedAt: new Date(),
    }).where(eq(customers.id, id));

    const updated = await db.query.customers.findFirst({
      where: eq(customers.id, id),
    });

    revalidatePath("/customers");
    revalidatePath(`/customers/${id}`);
    return { success: true, data: updated as Customer, message: "Pelanggan berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal memperbarui pelanggan") };
  }
}

export async function deleteCustomer(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.delete(customers).where(eq(customers.id, id));
    revalidatePath("/customers");
    return { success: true, message: "Pelanggan berhasil dihapus" };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(
        error,
        "Gagal menghapus pelanggan",
        "Pelanggan ini punya invoice, jadi tidak bisa dihapus",
      ),
    };
  }
}

/** The newest customers with this text in the name or the phone number */
export async function searchCustomers(query: string): Promise<CustomerChoice[]> {
  await requireAuth();

  return db.query.customers.findMany({
    columns: { id: true, fullName: true, phoneNumber: true },
    where: or(
      like(customers.fullName, `%${query}%`),
      like(customers.phoneNumber, `%${query}%`)
    ),
    orderBy: [desc(customers.createdAt)],
    limit: 20,
  });
}

export async function getCustomerStats() {
  await requireAuth();

  const [totalCustomers, newThisMonth] = await Promise.all([
    db.select({ count: count() }).from(customers),
    db.select({ count: count() }).from(customers).where(
      sql`MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())`
    ),
  ]);

  return {
    total: totalCustomers[0]?.count ?? 0,
    newThisMonth: newThisMonth[0]?.count ?? 0,
  };
}
