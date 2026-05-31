import { NextRequest, NextResponse } from "next/server";
import { handleXenditWebhook } from "@/actions/xendit";

// Xendit sends a callback-token header for verification
const XENDIT_WEBHOOK_TOKEN = process.env.XENDIT_WEBHOOK_TOKEN ?? "";

export async function POST(req: NextRequest) {
  try {
    // Verify Xendit callback token
    const callbackToken = req.headers.get("X-CALLBACK-TOKEN");
    if (XENDIT_WEBHOOK_TOKEN && callbackToken !== XENDIT_WEBHOOK_TOKEN) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await req.json();

    // Only handle invoice events
    if (payload.event !== "invoice.paid" && payload.status !== "PAID") {
      return NextResponse.json({ received: true });
    }

    await handleXenditWebhook({
      id: payload.id,
      external_id: payload.external_id,
      status: payload.status,
      paid_amount: payload.paid_amount,
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Xendit webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
