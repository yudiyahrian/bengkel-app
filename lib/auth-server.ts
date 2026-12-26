import "server-only";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";

export async function getServerSession() {
  const headersList = await headers();
  const session = await auth.api.getSession({
    headers: headersList,
  });
  return session;
}

export async function getSessionFromRequest(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });
    return session;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const session = await getServerSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export const isAdmin = (session: { user: { role?: unknown } }) =>
  session.user.role === "admin";

export async function requireAdmin() {
  const session = await requireAuth();
  if (!isAdmin(session)) throw new Error("Forbidden: Admin only");
  return session;
}

/** For pages: a cashier who types the address lands on the dashboard */
export async function requireAdminPage() {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (!isAdmin(session)) redirect("/dashboard");
}

/** What an action answers to a cashier. A thrown error would reach the page without its text. */
export const ADMIN_ONLY = {
  success: false,
  error: "Hanya admin yang boleh melakukan ini",
};
