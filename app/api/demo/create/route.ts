import { NextResponse } from "next/server";
import { db } from "@/db";
import { createAccount, type NewAccount } from "@/db/accounts";
import { user } from "@/db/schema";
import { demoKey } from "@/lib/demo";
import { inArray } from "drizzle-orm";

const DEMO_ACCOUNTS: NewAccount[] = [
  {
    name: "Admin Spart",
    email: "admin@workshop.com",
    password: "admin123",
    role: "admin",
  },
  {
    name: "Kasir Utama",
    email: "kasir@workshop.com",
    password: "kasir123",
    role: "cashier",
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  if (demoKey === null || searchParams.get("key") !== demoKey) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  try {
    const existingUsers = await db
      .select({
        email: user.email,
      })
      .from(user)
      .where(
        inArray(
          user.email,
          DEMO_ACCOUNTS.map((a) => a.email),
        ),
      );

    const existingEmails = new Set(existingUsers.map((u) => u.email));

    for (const demo of DEMO_ACCOUNTS) {
      if (!existingEmails.has(demo.email)) await createAccount(demo);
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
