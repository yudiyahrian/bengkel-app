import {
  mysqlTable,
  varchar,
  text,
  int,
  decimal,
  timestamp,
  mysqlEnum,
  index,
  primaryKey,
  boolean,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

// ─── Users ──────────────────────────────────────────────────────────────────

export const user = mysqlTable("user", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: mysqlEnum("role", ["admin", "cashier"]).notNull().default("cashier"),
  createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { fsp: 3 })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = mysqlTable(
  "session",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { fsp: 3 })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = mysqlTable(
  "account",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { fsp: 3 }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { fsp: 3 }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { fsp: 3 })
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = mysqlTable(
  "verification",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { fsp: 3 })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// ─── Customers ───────────────────────────────────────────────────────────────

export const customers = mysqlTable(
  "customers",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
    address: text("address"),
    email: varchar("email", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("customers_phone_idx").on(t.phoneNumber),
    index("customers_name_idx").on(t.fullName),
  ],
);

// ─── Vehicles ────────────────────────────────────────────────────────────────

export const vehicles = mysqlTable(
  "vehicles",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    customerId: varchar("customer_id", { length: 128 })
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    plateNumber: varchar("plate_number", { length: 20 }).notNull().unique(),
    brand: varchar("brand", { length: 100 }).notNull(),
    model: varchar("model", { length: 100 }).notNull(),
    year: int("year"),
    color: varchar("color", { length: 50 }),
    mileage: int("mileage").default(0),
    lastServiceDate: timestamp("last_service_date"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("vehicles_customer_id_idx").on(t.customerId),
    index("vehicles_plate_idx").on(t.plateNumber),
  ],
);

// ─── Products ─────────────────────────────────────────────────────────────────

export const products = mysqlTable(
  "products",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    name: varchar("name", { length: 255 }).notNull(),
    category: varchar("category", { length: 100 }),
    costPrice: decimal("cost_price", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    sellingPrice: decimal("selling_price", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    stock: int("stock").notNull().default(0),
    minimumStock: int("minimum_stock").notNull().default(5),
    unit: varchar("unit", { length: 20 }).default("pcs"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("products_name_idx").on(t.name),
    index("products_category_idx").on(t.category),
  ],
);

// ─── Services ────────────────────────────────────────────────────────────────

export const services = mysqlTable(
  "services",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    name: varchar("name", { length: 255 }).notNull(),
    category: varchar("category", { length: 100 }),
    servicePrice: decimal("service_price", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [index("services_name_idx").on(t.name)],
);

// ─── Invoices ────────────────────────────────────────────────────────────────

export const invoices = mysqlTable(
  "invoices",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    invoiceNumber: varchar("invoice_number", { length: 50 }).notNull().unique(),
    customerId: varchar("customer_id", { length: 128 })
      .notNull()
      .references(() => customers.id),
    vehicleId: varchar("vehicle_id", { length: 128 })
      .notNull()
      .references(() => vehicles.id),
    subtotal: decimal("subtotal", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    discount: decimal("discount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    tax: decimal("tax", { precision: 15, scale: 2 }).notNull().default("0"),
    total: decimal("total", { precision: 15, scale: 2 }).notNull().default("0"),
    paymentStatus: mysqlEnum("payment_status", ["unpaid", "dp", "paid"])
      .notNull()
      .default("unpaid"),
    paidAmount: decimal("paid_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    remainingAmount: decimal("remaining_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    notes: text("notes"),
    mechanicName: varchar("mechanic_name", { length: 255 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("invoices_customer_id_idx").on(t.customerId),
    index("invoices_vehicle_id_idx").on(t.vehicleId),
    index("invoices_number_idx").on(t.invoiceNumber),
    index("invoices_status_idx").on(t.paymentStatus),
    index("invoices_created_at_idx").on(t.createdAt),
  ],
);

// ─── Invoice Items ────────────────────────────────────────────────────────────

export const invoiceItems = mysqlTable(
  "invoice_items",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    invoiceId: varchar("invoice_id", { length: 128 })
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    itemType: mysqlEnum("item_type", ["product", "service"]).notNull(),
    productId: varchar("product_id", { length: 128 }).references(
      () => products.id,
    ),
    serviceId: varchar("service_id", { length: 128 }).references(
      () => services.id,
    ),
    itemName: varchar("item_name", { length: 255 }).notNull(),
    quantity: int("quantity").notNull().default(1),
    price: decimal("price", { precision: 15, scale: 2 }).notNull().default("0"),
    costPrice: decimal("cost_price", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    total: decimal("total", { precision: 15, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("invoice_items_invoice_id_idx").on(t.invoiceId)],
);

// ─── Online Payments ──────────────────────────────────────────────────────────

/** One row for every payment link. This is how a payment finds its invoice and counts only once. */
export const onlinePayments = mysqlTable(
  "online_payments",
  {
    // Goes to Xendit as external_id and comes back with the payment
    id: varchar("id", { length: 128 }).primaryKey(),
    // Empty after the invoice was deleted. The money still came in, so the row stays.
    invoiceId: varchar("invoice_id", { length: 128 }).references(
      () => invoices.id,
      { onDelete: "set null" },
    ),
    xenditId: varchar("xendit_id", { length: 128 }),
    url: text("url"),
    amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
    status: mysqlEnum("status", ["pending", "paid", "expired"])
      .notNull()
      .default("pending"),
    paidAmount: decimal("paid_amount", { precision: 15, scale: 2 }),
    paidAt: timestamp("paid_at"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("online_payments_invoice_id_idx").on(t.invoiceId)],
);

// ─── Vehicle Estimations ──────────────────────────────────────────────────────

export const vehicleEstimations = mysqlTable(
  "vehicle_estimations",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    vehicleId: varchar("vehicle_id", { length: 128 })
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    issueName: varchar("issue_name", { length: 255 }).notNull(),
    issueDescription: text("issue_description"),
    estimatedCost: decimal("estimated_cost", { precision: 15, scale: 2 }),
    status: mysqlEnum("status", ["active", "in_progress", "solved"])
      .notNull()
      .default("active"),
    solvedDate: timestamp("solved_date"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("estimations_vehicle_id_idx").on(t.vehicleId),
    index("estimations_status_idx").on(t.status),
  ],
);

// ─── Reminders ───────────────────────────────────────────────────────────────

export const reminders = mysqlTable(
  "reminders",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    customerId: varchar("customer_id", { length: 128 })
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: varchar("vehicle_id", { length: 128 })
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    reminderType: mysqlEnum("reminder_type", [
      "oil_change",
      "periodic_service",
      "unpaid_invoice",
      "custom",
    ]).notNull(),
    reminderDate: timestamp("reminder_date").notNull(),
    status: mysqlEnum("status", ["pending", "sent", "done", "cancelled"])
      .notNull()
      .default("pending"),
    message: text("message"),
    invoiceId: varchar("invoice_id", { length: 128 }).references(
      () => invoices.id,
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("reminders_customer_id_idx").on(t.customerId),
    index("reminders_vehicle_id_idx").on(t.vehicleId),
    index("reminders_date_idx").on(t.reminderDate),
    index("reminders_status_idx").on(t.status),
  ],
);

// ─── Stock Movements ──────────────────────────────────────────────────────────

export const stockMovements = mysqlTable(
  "stock_movements",
  {
    id: varchar("id", { length: 128 })
      .primaryKey()
      .$defaultFn(() => createId()),
    productId: varchar("product_id", { length: 128 })
      .notNull()
      .references(() => products.id),
    movementType: mysqlEnum("movement_type", [
      "in",
      "out",
      "adjustment",
    ]).notNull(),
    quantity: int("quantity").notNull(),
    previousStock: int("previous_stock").notNull(),
    currentStock: int("current_stock").notNull(),
    notes: text("notes"),
    invoiceId: varchar("invoice_id", { length: 128 }).references(
      () => invoices.id,
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("stock_movements_product_id_idx").on(t.productId)],
);

// ─── Relations ───────────────────────────────────────────────────────────────

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  vehicles: many(vehicles),
  invoices: many(invoices),
  reminders: many(reminders),
}));

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  customer: one(customers, {
    fields: [vehicles.customerId],
    references: [customers.id],
  }),
  invoices: many(invoices),
  estimations: many(vehicleEstimations),
  reminders: many(reminders),
}));

export const productsRelations = relations(products, ({ many }) => ({
  invoiceItems: many(invoiceItems),
  stockMovements: many(stockMovements),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  invoiceItems: many(invoiceItems),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  customer: one(customers, {
    fields: [invoices.customerId],
    references: [customers.id],
  }),
  vehicle: one(vehicles, {
    fields: [invoices.vehicleId],
    references: [vehicles.id],
  }),
  items: many(invoiceItems),
  onlinePayments: many(onlinePayments),
  reminders: many(reminders),
  stockMovements: many(stockMovements),
}));

export const onlinePaymentsRelations = relations(onlinePayments, ({ one }) => ({
  invoice: one(invoices, {
    fields: [onlinePayments.invoiceId],
    references: [invoices.id],
  }),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
  product: one(products, {
    fields: [invoiceItems.productId],
    references: [products.id],
  }),
  service: one(services, {
    fields: [invoiceItems.serviceId],
    references: [services.id],
  }),
}));

export const vehicleEstimationsRelations = relations(
  vehicleEstimations,
  ({ one }) => ({
    vehicle: one(vehicles, {
      fields: [vehicleEstimations.vehicleId],
      references: [vehicles.id],
    }),
  }),
);

export const remindersRelations = relations(reminders, ({ one }) => ({
  customer: one(customers, {
    fields: [reminders.customerId],
    references: [customers.id],
  }),
  vehicle: one(vehicles, {
    fields: [reminders.vehicleId],
    references: [vehicles.id],
  }),
  invoice: one(invoices, {
    fields: [reminders.invoiceId],
    references: [invoices.id],
  }),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  product: one(products, {
    fields: [stockMovements.productId],
    references: [products.id],
  }),
  invoice: one(invoices, {
    fields: [stockMovements.invoiceId],
    references: [invoices.id],
  }),
}));
