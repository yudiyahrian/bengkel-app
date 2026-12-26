"use server";

import { db } from "@/db";
import { vehicles, invoices, vehicleEstimations, reminders } from "@/db/schema";
import { eq, like, or, desc, count } from "drizzle-orm";
import { vehicleSchema, type VehicleFormData } from "@/schemas";
import { requireAuth } from "@/lib/auth-server";
import { errorMessage } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import type { ApiResponse, PaginatedResponse, Vehicle } from "@/types";

export async function getVehicles(
  page = 1,
  pageSize = 10,
  search = ""
): Promise<PaginatedResponse<Vehicle>> {
  await requireAuth();

  const offset = (page - 1) * pageSize;
  const whereClause = search
    ? or(
        like(vehicles.plateNumber, `%${search}%`),
        like(vehicles.brand, `%${search}%`),
        like(vehicles.model, `%${search}%`)
      )
    : undefined;

  const [data, totalResult] = await Promise.all([
    db.query.vehicles.findMany({
      where: whereClause,
      orderBy: [desc(vehicles.createdAt)],
      limit: pageSize,
      offset,
      with: { customer: true },
    }),
    db.select({ count: count() }).from(vehicles).where(whereClause),
  ]);

  return {
    data: data as Vehicle[],
    total: totalResult[0]?.count ?? 0,
    page,
    pageSize,
    totalPages: Math.ceil((totalResult[0]?.count ?? 0) / pageSize),
  };
}

export async function getVehicleById(id: string) {
  await requireAuth();

  return db.query.vehicles.findFirst({
    where: eq(vehicles.id, id),
    with: {
      customer: true,
      estimations: { orderBy: [desc(vehicleEstimations.createdAt)] },
      invoices: {
        orderBy: [desc(invoices.createdAt)],
        limit: 10,
      },
      reminders: {
        orderBy: [desc(reminders.createdAt)],
        limit: 10,
        with: { customer: true },
      },
    },
  });
}

export async function getVehiclesByCustomer(customerId: string) {
  await requireAuth();

  return db.query.vehicles.findMany({
    where: eq(vehicles.customerId, customerId),
    orderBy: [desc(vehicles.createdAt)],
  });
}

export async function createVehicle(data: VehicleFormData): Promise<ApiResponse<Vehicle>> {
  await requireAuth();

  try {
    const validated = vehicleSchema.parse(data);

    const existing = await db.query.vehicles.findFirst({
      where: eq(vehicles.plateNumber, validated.plateNumber),
    });
    if (existing) return { success: false, error: "Nomor plat sudah terdaftar" };

    await db.insert(vehicles).values({
      customerId: validated.customerId,
      plateNumber: validated.plateNumber,
      brand: validated.brand,
      model: validated.model,
      year: validated.year ?? null,
      color: validated.color || null,
      mileage: validated.mileage ?? 0,
    });

    revalidatePath("/vehicles");
    revalidatePath(`/customers/${validated.customerId}`);
    return { success: true, message: "Kendaraan berhasil didaftarkan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal mendaftarkan kendaraan") };
  }
}

export async function updateVehicle(id: string, data: VehicleFormData): Promise<ApiResponse<Vehicle>> {
  await requireAuth();

  try {
    const validated = vehicleSchema.parse(data);

    const conflict = await db.query.vehicles.findFirst({
      where: eq(vehicles.plateNumber, validated.plateNumber),
    });
    if (conflict && conflict.id !== id) {
      return { success: false, error: "Nomor plat sudah digunakan kendaraan lain" };
    }

    await db.update(vehicles).set({
      customerId: validated.customerId,
      plateNumber: validated.plateNumber,
      brand: validated.brand,
      model: validated.model,
      year: validated.year ?? null,
      color: validated.color || null,
      mileage: validated.mileage ?? 0,
      updatedAt: new Date(),
    }).where(eq(vehicles.id, id));

    revalidatePath("/vehicles");
    revalidatePath(`/vehicles/${id}`);
    return { success: true, message: "Kendaraan berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal memperbarui kendaraan") };
  }
}

export async function deleteVehicle(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.delete(vehicles).where(eq(vehicles.id, id));
    revalidatePath("/vehicles");
    return { success: true, message: "Kendaraan berhasil dihapus" };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(
        error,
        "Gagal menghapus kendaraan",
        "Kendaraan ini punya invoice, jadi tidak bisa dihapus",
      ),
    };
  }
}

export async function updateVehicleMileage(id: string, mileage: number): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.update(vehicles).set({ mileage, updatedAt: new Date() }).where(eq(vehicles.id, id));
    revalidatePath(`/vehicles/${id}`);
    return { success: true, message: "Kilometer berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: "Gagal memperbarui kilometer" };
  }
}
