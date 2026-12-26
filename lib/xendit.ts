import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, inArray, ne } from "drizzle-orm";
import { after } from "next/server";
import { db, type Transaction } from "@/db";
import { invoices, onlinePayments, reminders } from "@/db/schema";
import { UserError } from "@/lib/errors";
import { paymentColumns } from "@/lib/payment";

const XENDIT_API_URL = "https://api.xendit.co";
const LINK_DAYS = 3;

// These were in .env.example, so everybody knows them
const EXAMPLE_VALUES = [
  "xnd_development_YOUR_SECRET_KEY_HERE",
  "your-xendit-webhook-callback-token",
];
const ownValue = (value?: string) =>
  value && !EXAMPLE_VALUES.includes(value) ? value : null;

/** Both keys from the Xendit dashboard, or null as long as online payment is not set up */
export function xenditKeys() {
  const secretKey = ownValue(process.env.XENDIT_SECRET_KEY);
  // Without this one nobody could tell a real payment from a made-up one
  const webhookToken = ownValue(process.env.XENDIT_WEBHOOK_TOKEN);
  return secretKey && webhookToken ? { secretKey, webhookToken } : null;
}

export function isFromXendit(token: string | null) {
  const keys = xenditKeys();
  if (!keys || !token) return false;
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(token), hash(keys.webhookToken));
}

async function askXendit(path: string, body?: object) {
  const response = await fetch(XENDIT_API_URL + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${xenditKeys()?.secretKey}:`).toString("base64")}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json();
  if (!response.ok) {
    console.error("Xendit error:", data);
    throw new UserError(
      `Xendit menolak permintaan: ${data.message ?? data.error_code ?? response.status}`,
    );
  }
  return data;
}

// ─── Payment links ────────────────────────────────────────────────────────────

type OnlinePayment = typeof onlinePayments.$inferSelect;

/**
 * Takes the open links of an invoice out of use, except those that ask for what
 * is still left. Give them to closeLinks after the transaction.
 */
export async function retireLinks(
  tx: Transaction,
  invoiceId: string,
  remaining = 0,
) {
  const links = await tx
    .select()
    .from(onlinePayments)
    .where(
      and(
        eq(onlinePayments.invoiceId, invoiceId),
        eq(onlinePayments.status, "pending"),
        ne(onlinePayments.amount, remaining.toString()),
      ),
    );
  await tx
    .update(onlinePayments)
    .set({ status: "expired" })
    .where(
      inArray(
        onlinePayments.id,
        links.map((link) => link.id),
      ),
    );
  return links;
}

/** Closes links at Xendit as soon as the answer is sent, so that nobody pays twice */
export function closeLinks(links: OnlinePayment[]) {
  if (!xenditKeys()) return;
  for (const link of links) {
    after(() =>
      askXendit(`/invoices/${link.xenditId}/expire!`).catch((error) =>
        // If it was paid a moment ago, the webhook still adds the money to the invoice
        console.error(`Could not close the payment link ${link.id}:`, error),
      ),
    );
  }
}

/** The link for what is left of an invoice. The same one again for as long as it can be paid. */
export async function getPaymentLink(invoiceId: string) {
  const { retired, ...link } = await db.transaction(async (tx) => {
    // Locked until the link is saved: two clicks must not make two links
    const [locked] = await tx
      .select({ id: invoices.id })
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .for("update");
    const invoice =
      locked &&
      (await tx.query.invoices.findFirst({
        where: eq(invoices.id, invoiceId),
        with: { customer: true, vehicle: true, items: true },
      }));
    if (!invoice) throw new UserError("Invoice tidak ditemukan");

    const amount = Math.ceil(Number(invoice.remainingAmount));
    if (amount <= 0) throw new UserError("Invoice ini sudah lunas");

    const [open] = await tx
      .select()
      .from(onlinePayments)
      .where(
        and(
          eq(onlinePayments.invoiceId, invoiceId),
          eq(onlinePayments.status, "pending"),
          eq(onlinePayments.amount, amount.toString()),
        ),
      );
    // The customer needs some time to pay, so a link in its last hour gets replaced
    const inOneHour = new Date(Date.now() + 60 * 60 * 1000);
    if (open?.url && open.expiresAt && open.expiresAt > inOneHour) {
      return {
        invoiceUrl: open.url,
        amount,
        expiresAt: open.expiresAt,
        retired: [],
      };
    }
    const retired = await retireLinks(tx, invoiceId);

    const id = `${invoice.invoiceNumber}-${Date.now()}`;
    const data = await askXendit("/v2/invoices", {
      external_id: id,
      amount,
      description: `Pembayaran invoice ${invoice.invoiceNumber} – ${invoice.vehicle.plateNumber} (${invoice.customer.fullName})`,
      invoice_duration: LINK_DAYS * 86400,
      customer: {
        given_names: invoice.customer.fullName,
        email: invoice.customer.email ?? undefined,
        mobile_number: normalizePhone(invoice.customer.phoneNumber),
      },
      customer_notification_preference: {
        invoice_created: ["whatsapp", "sms"],
        invoice_reminder: ["whatsapp", "sms"],
        invoice_paid: ["whatsapp", "sms"],
      },
      currency: "IDR",
      items: invoice.items.map((item) => ({
        name: item.itemName,
        quantity: item.quantity,
        price: Math.round(Number(item.price)),
        category: item.itemType === "product" ? "Produk" : "Jasa",
      })),
      fees: [],
    });

    const expiresAt = new Date(
      data.expiry_date ?? Date.now() + LINK_DAYS * 86400 * 1000,
    );
    await tx.insert(onlinePayments).values({
      id,
      invoiceId,
      xenditId: data.id,
      url: data.invoice_url,
      amount: amount.toString(),
      expiresAt,
    });
    return {
      invoiceUrl: data.invoice_url as string,
      amount,
      expiresAt,
      retired,
    };
  });

  closeLinks(retired);
  return link;
}

// ─── Incoming payments ────────────────────────────────────────────────────────

/** Adds an online payment to its invoice. Xendit can report the same payment more than once. */
export async function recordPayment(externalId: string, paidAmount?: number) {
  const retired = await db.transaction(async (tx) => {
    const [link] = await tx
      .select({ invoiceId: onlinePayments.invoiceId })
      .from(onlinePayments)
      .where(eq(onlinePayments.id, externalId));

    const [invoice] = await tx
      .select()
      .from(invoices)
      .where(
        link
          ? eq(invoices.id, link.invoiceId ?? "")
          : // Made before this table existed: the id starts with the invoice number
            eq(invoices.invoiceNumber, externalId.replace(/-\d+$/, "")),
      )
      .for("update");

    // Read again behind the lock, so that two reports at the same time count once
    const [payment] = await tx
      .select()
      .from(onlinePayments)
      .where(eq(onlinePayments.id, externalId))
      .for("update");
    if (payment?.status === "paid") return [];

    const asked = Number(payment?.amount ?? invoice?.remainingAmount ?? 0);
    const paid = paidAmount ?? asked;
    const values = {
      status: "paid" as const,
      paidAmount: paid.toString(),
      paidAt: new Date(),
    };
    if (payment) {
      await tx
        .update(onlinePayments)
        .set(values)
        .where(eq(onlinePayments.id, externalId));
    } else if (invoice) {
      await tx.insert(onlinePayments).values({
        ...values,
        id: externalId,
        invoiceId: invoice.id,
        amount: paid.toString(),
      });
    }

    if (!invoice) {
      console.error(`Payment ${externalId} of ${paid} has no invoice`);
      return [];
    }

    // A fee that the customer paid on top is not part of the invoice
    const received = payment ? Math.min(paid, asked) : paid;
    const columns = paymentColumns(
      Number(invoice.total),
      Number(invoice.paidAmount) + received,
    );
    await tx
      .update(invoices)
      .set({ ...columns, updatedAt: new Date() })
      .where(eq(invoices.id, invoice.id));
    if (columns.paymentStatus === "paid") {
      await closeUnpaidReminders(tx, invoice.id);
    }
    return retireLinks(tx, invoice.id, Number(columns.remainingAmount));
  });
  closeLinks(retired);
}

export async function closeUnpaidReminders(tx: Transaction, invoiceId: string) {
  await tx
    .update(reminders)
    .set({ status: "done", updatedAt: new Date() })
    .where(
      and(
        eq(reminders.invoiceId, invoiceId),
        eq(reminders.reminderType, "unpaid_invoice"),
      ),
    );
}

function normalizePhone(phone: string): string {
  const clean = phone.replace(/\D/g, "");
  if (clean.startsWith("0")) return "+62" + clean.slice(1);
  if (clean.startsWith("62")) return "+" + clean;
  return "+62" + clean;
}
