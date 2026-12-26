import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isFromXendit, recordPayment } from "@/lib/xendit";

const paymentSchema = z.object({
  external_id: z.string().min(1),
  status: z.enum(["PAID", "SETTLED"]),
  paid_amount: z.number().positive().optional(),
});

export async function POST(req: NextRequest) {
  // Anybody can send something to this address. Only Xendit knows the token.
  if (!isFromXendit(req.headers.get("X-CALLBACK-TOKEN"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Xendit also reports links that ran out and other things that are not a payment
    const event = paymentSchema.safeParse(await req.json());
    if (event.success) {
      await recordPayment(event.data.external_id, event.data.paid_amount);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    // Xendit tries again later when the answer is an error
    console.error("Xendit webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}
