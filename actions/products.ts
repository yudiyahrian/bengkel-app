"use server";

import { db } from "@/db";
import { products, services, stockMovements } from "@/db/schema";
import { eq, like, desc, count, lte, sql } from "drizzle-orm";
import { productSchema, serviceSchema, stockAdjustmentSchema } from "@/schemas";
import type { ProductFormData, ServiceFormData, StockAdjustmentFormData } from "@/schemas";
import { ADMIN_ONLY, isAdmin, requireAdmin, requireAuth } from "@/lib/auth-server";
import { UserError, errorMessage } from "@/lib/errors";
import { revalidatePath } from "next/cache";
import type { ApiResponse, PaginatedResponse, Product, Service } from "@/types";

// ─── Products ─────────────────────────────────────────────────────────────────

export async function getProducts(
  page = 1, pageSize = 10, search = "", category = ""
): Promise<PaginatedResponse<Product>> {
  await requireAdmin();

  const offset = (page - 1) * pageSize;
  const conditions = [];
  if (search) conditions.push(like(products.name, `%${search}%`));
  if (category) conditions.push(eq(products.category, category));

  const whereClause = conditions.length > 0
    ? conditions.reduce((acc, c) => (acc ? sql`${acc} AND ${c}` : c))
    : undefined;

  const [data, totalResult] = await Promise.all([
    db.query.products.findMany({
      where: whereClause as never,
      orderBy: [desc(products.createdAt)],
      limit: pageSize,
      offset,
    }),
    db.select({ count: count() }).from(products).where(whereClause as never),
  ]);

  const total = totalResult[0]?.count ?? 0;
  return { data: data as Product[], total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

/** For everybody who makes invoices, so without the cost prices */
export async function getAllProducts() {
  await requireAuth();
  return db.query.products.findMany({
    columns: { costPrice: false },
    orderBy: [products.name],
  });
}

export async function getLowStockProducts() {
  await requireAuth();
  return db.query.products.findMany({
    columns: { costPrice: false },
    where: lte(products.stock, products.minimumStock),
    orderBy: [products.stock],
  });
}

export async function getProductById(id: string): Promise<Product | null> {
  await requireAdmin();
  const product = await db.query.products.findFirst({ where: eq(products.id, id) });
  return product as Product | null;
}

export async function createProduct(data: ProductFormData): Promise<ApiResponse<Product>> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    const validated = productSchema.parse(data);
    await db.insert(products).values({
      name: validated.name,
      category: validated.category || null,
      costPrice: validated.costPrice.toString(),
      sellingPrice: validated.sellingPrice.toString(),
      stock: validated.stock,
      minimumStock: validated.minimumStock,
      unit: validated.unit,
    });

    revalidatePath("/products");
    return { success: true, message: "Produk berhasil ditambahkan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal menambahkan produk") };
  }
}

export async function updateProduct(id: string, data: ProductFormData): Promise<ApiResponse> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    const validated = productSchema.parse(data);
    await db.update(products).set({
      name: validated.name,
      category: validated.category || null,
      costPrice: validated.costPrice.toString(),
      sellingPrice: validated.sellingPrice.toString(),
      // Not the stock: the form may be older than the last sale. See adjustStock.
      minimumStock: validated.minimumStock,
      unit: validated.unit,
      updatedAt: new Date(),
    }).where(eq(products.id, id));

    revalidatePath("/products");
    return { success: true, message: "Produk berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal memperbarui produk") };
  }
}

export async function deleteProduct(id: string): Promise<ApiResponse> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    await db.delete(products).where(eq(products.id, id));
    revalidatePath("/products");
    return { success: true, message: "Produk berhasil dihapus" };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(
        error,
        "Gagal menghapus produk",
        "Produk ini sudah punya riwayat stok atau invoice, jadi tidak bisa dihapus",
      ),
    };
  }
}

export async function adjustStock(data: StockAdjustmentFormData): Promise<ApiResponse> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    const validated = stockAdjustmentSchema.parse(data);

    await db.transaction(async (tx) => {
      // Locked, so that a sale at the same moment is not lost
      const [product] = await tx
        .select()
        .from(products)
        .where(eq(products.id, validated.productId))
        .for("update");
      if (!product) throw new UserError("Produk tidak ditemukan");

      let newStock = product.stock;
      if (validated.movementType === "in") newStock += validated.quantity;
      else if (validated.movementType === "out") newStock -= validated.quantity;
      else newStock = validated.quantity;

      if (newStock < 0) throw new UserError("Stok tidak mencukupi");

      await tx.update(products)
        .set({ stock: newStock, updatedAt: new Date() })
        .where(eq(products.id, validated.productId));

      await tx.insert(stockMovements).values({
        productId: validated.productId,
        movementType: validated.movementType,
        quantity: validated.quantity,
        previousStock: product.stock,
        currentStock: newStock,
        notes: validated.notes || null,
      });
    });

    revalidatePath("/products");
    return { success: true, message: "Stok berhasil disesuaikan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal menyesuaikan stok") };
  }
}

export async function getProductCategories(): Promise<string[]> {
  await requireAuth();
  const rows = await db
    .selectDistinct({ category: products.category })
    .from(products)
    .where(sql`${products.category} IS NOT NULL`);
  return rows.map((r) => r.category!).filter(Boolean);
}

// ─── Services ─────────────────────────────────────────────────────────────────

export async function getServices(
  page = 1, pageSize = 10, search = ""
): Promise<PaginatedResponse<Service>> {
  await requireAdmin();

  const offset = (page - 1) * pageSize;
  const whereClause = search ? like(services.name, `%${search}%`) : undefined;

  const [data, totalResult] = await Promise.all([
    db.query.services.findMany({
      where: whereClause,
      orderBy: [desc(services.createdAt)],
      limit: pageSize,
      offset,
    }),
    db.select({ count: count() }).from(services).where(whereClause),
  ]);

  const total = totalResult[0]?.count ?? 0;
  return { data: data as Service[], total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getAllServices() {
  await requireAuth();
  return db.query.services.findMany({ orderBy: [services.name] });
}

export async function createService(data: ServiceFormData): Promise<ApiResponse<Service>> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    const validated = serviceSchema.parse(data);
    await db.insert(services).values({
      name: validated.name,
      category: validated.category || null,
      servicePrice: validated.servicePrice.toString(),
      notes: validated.notes || null,
    });

    revalidatePath("/services");
    return { success: true, message: "Servis berhasil ditambahkan" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal menambahkan servis") };
  }
}

export async function updateService(id: string, data: ServiceFormData): Promise<ApiResponse> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    const validated = serviceSchema.parse(data);
    await db.update(services).set({
      name: validated.name,
      category: validated.category || null,
      servicePrice: validated.servicePrice.toString(),
      notes: validated.notes || null,
      updatedAt: new Date(),
    }).where(eq(services.id, id));

    revalidatePath("/services");
    return { success: true, message: "Servis berhasil diperbarui" };
  } catch (error) {
    return { success: false, error: errorMessage(error, "Gagal memperbarui servis") };
  }
}

export async function deleteService(id: string): Promise<ApiResponse> {
  if (!isAdmin(await requireAuth())) return ADMIN_ONLY;

  try {
    await db.delete(services).where(eq(services.id, id));
    revalidatePath("/services");
    return { success: true, message: "Servis berhasil dihapus" };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(
        error,
        "Gagal menghapus servis",
        "Servis ini ada di invoice, jadi tidak bisa dihapus",
      ),
    };
  }
}
