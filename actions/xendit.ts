"use server";

import { requireAuth } from "@/lib/auth-server";
import { errorMessage } from "@/lib/errors";
import { getPaymentLink, xenditKeys } from "@/lib/xendit";
import type { ApiResponse } from "@/types";

export interface XenditPaymentLink {
  invoiceUrl: string;
  amount: number;
  expiresAt: Date;
}

export async function createXenditPaymentLink(
  invoiceId: string,
): Promise<ApiResponse<XenditPaymentLink>> {
  await requireAuth();

  if (!xenditKeys()) {
    return {
      success: false,
      error:
        "Pembayaran online belum diatur. Isi XENDIT_SECRET_KEY dan XENDIT_WEBHOOK_TOKEN di server.",
    };
  }

  try {
    return {
      success: true,
      message: "Link pembayaran berhasil dibuat",
      data: await getPaymentLink(invoiceId),
    };
  } catch (error) {
    return {
      success: false,
      error: errorMessage(error, "Gagal membuat link pembayaran. Coba lagi."),
    };
  }
}
