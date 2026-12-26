import { UserError } from "@/lib/errors";
import { formatCurrency } from "@/lib/utils";
import type { PaymentStatus } from "@/types";

/** The three payment columns of an invoice, always in step with each other */
export function paymentColumns(total: number, paid: number) {
  const remaining = Math.max(0, total - paid);
  const paymentStatus: PaymentStatus =
    remaining === 0 ? "paid" : paid > 0 ? "dp" : "unpaid";

  return {
    paymentStatus,
    paidAmount: paid.toString(),
    remainingAmount: remaining.toString(),
  };
}

/** Checks what the cashier chose against the total. "Lunas" without an amount means all of it. */
export function chosenPayment(
  total: number,
  status: PaymentStatus,
  amount: number,
) {
  const paid =
    status === "unpaid" ? 0 : status === "paid" && !amount ? total : amount;

  if (paid > total) {
    throw new UserError(
      `Jumlah dibayar melebihi total ${formatCurrency(total)}`,
    );
  }
  if (status === "paid" && paid < total) {
    throw new UserError(
      `Jumlah dibayar kurang dari total ${formatCurrency(total)}. Pilih DP untuk bayar sebagian.`,
    );
  }
  if (status === "dp" && paid <= 0) {
    throw new UserError("Masukkan jumlah yang dibayar");
  }

  return paymentColumns(total, paid);
}
