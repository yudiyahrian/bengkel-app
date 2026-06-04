import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import { inArray } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  if (searchParams.get("key") !== process.env.DEMO_SEED_KEY) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  try {
    const existingUsers = await db
      .select({
        email: user.email,
      })
      .from(user)
      .where(inArray(user.email, ["admin@workshop.com", "kasir@workshop.com"]));

    const existingEmails = new Set(existingUsers.map((u) => u.email));

    if (!existingEmails.has("admin@workshop.com")) {
      await auth.api.signUpEmail({
        body: {
          name: "Admin Spart",
          email: "admin@workshop.com",
          password: "admin123",
          role: "admin",
        },
      });
    }

    if (!existingEmails.has("kasir@workshop.com")) {
      await auth.api.signUpEmail({
        body: {
          name: "Kasir Utama",
          email: "kasir@workshop.com",
          password: "kasir123",
          role: "cashier",
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Demo accounts created",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
