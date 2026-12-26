"use server";

import { db } from "@/db";
import { vehicleEstimations, reminders } from "@/db/schema";
import { eq, desc, and, lte, gte } from "drizzle-orm";
import { estimationSchema, reminderSchema } from "@/schemas";
import type { EstimationFormData, ReminderFormData } from "@/schemas";
import { requireAuth } from "@/lib/auth-server";
import { errorMessage } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import type { ApiResponse } from "@/types";

// ─── Estimations ──────────────────────────────────────────────────────────────

export async function getEstimationsByVehicle(vehicleId: string) {
  await requireAuth();
  return db.query.vehicleEstimations.findMany({
    where: eq(vehicleEstimations.vehicleId, vehicleId),
    orderBy: [desc(vehicleEstimations.createdAt)],
    with: { vehicle: { with: { customer: true } } },
  });
}

export async function createEstimation(data: EstimationFormData): Promise<ApiResponse> {
  await requireAuth();

  try {
    const validated = estimationSchema.parse(data);
    await db.insert(vehicleEstimations).values({
      vehicleId: validated.vehicleId,
      issueName: validated.issueName,
      issueDescription: validated.issueDescription || null,
      estimatedCost: validated.estimatedCost ? validated.estimatedCost.toString() : null,
      status: validated.status,
    });

    revalidatePath(`/vehicles/${validated.vehicleId}`);
    return { success: true, message: "Estimasi berhasil ditambahkan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal menambahkan estimasi") };
  }
}

export async function updateEstimation(id: string, data: EstimationFormData): Promise<ApiResponse> {
  await requireAuth();

  try {
    const validated = estimationSchema.parse(data);
    await db.update(vehicleEstimations).set({
      issueName: validated.issueName,
      issueDescription: validated.issueDescription || null,
      estimatedCost: validated.estimatedCost ? validated.estimatedCost.toString() : null,
      status: validated.status,
      updatedAt: new Date(),
    }).where(eq(vehicleEstimations.id, id));

    revalidatePath(`/vehicles/${validated.vehicleId}`);
    return { success: true, message: "Estimasi berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: "Gagal memperbarui estimasi" };
  }
}

export async function markEstimationSolved(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.update(vehicleEstimations).set({
      status: "solved",
      solvedDate: new Date(),
      updatedAt: new Date(),
    }).where(eq(vehicleEstimations.id, id));

    return { success: true, message: "Masalah berhasil ditandai selesai" };
  } catch (error) {
    return { success: false, error: "Gagal memperbarui status" };
  }
}

export async function deleteEstimation(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.delete(vehicleEstimations).where(eq(vehicleEstimations.id, id));
    return { success: true, message: "Estimasi berhasil dihapus" };
  } catch (error) {
    return { success: false, error: "Gagal menghapus estimasi" };
  }
}

// ─── Reminders ───────────────────────────────────────────────────────────────

export async function getReminders(status?: string) {
  await requireAuth();

  const whereClause = status && status !== "all"
    ? eq(reminders.status, status as "pending" | "sent" | "done" | "cancelled")
    : undefined;

  return db.query.reminders.findMany({
    where: whereClause,
    orderBy: [reminders.reminderDate],
    with: {
      customer: true,
      vehicle: true,
      invoice: true,
    },
  });
}

export async function getUpcomingReminders(days = 7) {
  await requireAuth();

  const from = new Date();
  const to = new Date();
  to.setDate(to.getDate() + days);

  return db.query.reminders.findMany({
    where: and(
      gte(reminders.reminderDate, from),
      lte(reminders.reminderDate, to),
      eq(reminders.status, "pending")
    ),
    orderBy: [reminders.reminderDate],
    with: { customer: true, vehicle: true, invoice: true },
  });
}

export async function getOverdueReminders() {
  await requireAuth();

  return db.query.reminders.findMany({
    where: and(
      lte(reminders.reminderDate, new Date()),
      eq(reminders.status, "pending")
    ),
    orderBy: [desc(reminders.reminderDate)],
    with: { customer: true, vehicle: true, invoice: true },
  });
}

export async function createReminder(data: ReminderFormData): Promise<ApiResponse> {
  await requireAuth();

  try {
    const validated = reminderSchema.parse(data);
    await db.insert(reminders).values({
      customerId: validated.customerId,
      vehicleId: validated.vehicleId,
      reminderType: validated.reminderType,
      reminderDate: validated.reminderDate,
      status: "pending",
      message: validated.message || null,
      invoiceId: validated.invoiceId || null,
    });

    revalidatePath("/reminders");
    revalidatePath("/dashboard");
    return { success: true, message: "Pengingat berhasil dibuat" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal membuat pengingat") };
  }
}

export async function updateReminderStatus(
  id: string,
  status: "pending" | "sent" | "done" | "cancelled"
): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.update(reminders).set({ status, updatedAt: new Date() })
      .where(eq(reminders.id, id));

    revalidatePath("/reminders");
    revalidatePath("/dashboard");
    return { success: true, message: "Status pengingat berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: "Gagal memperbarui status" };
  }
}

export async function deleteReminder(id: string): Promise<ApiResponse> {
  await requireAuth();

  try {
    await db.delete(reminders).where(eq(reminders.id, id));
    revalidatePath("/reminders");
    return { success: true, message: "Pengingat berhasil dihapus" };
  } catch (error) {
    return { success: false, error: "Gagal menghapus pengingat" };
  }
}

export async function autoCreateServiceReminder(
  customerId: string,
  vehicleId: string,
  type: "oil_change" | "periodic_service"
) {
  await requireAuth();

  const reminderDate = new Date();
  // 6 months from now
  reminderDate.setMonth(reminderDate.getMonth() + 6);

  await db.insert(reminders).values({
    customerId,
    vehicleId,
    reminderType: type,
    reminderDate,
    status: "pending",
  });
}
