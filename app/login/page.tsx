import { LoginForm } from "@/features/auth/login-form";
import { getServerSession } from "@/lib/auth-server";
import { demoKey } from "@/lib/demo";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const session = await getServerSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/25">
            <svg
              className="w-7 h-7 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Spart</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Sistem Manajemen Workshop Modern
          </p>
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-xl p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Selamat Datang</h2>
            <p className="text-sm text-muted-foreground">
              Masuk ke akun Anda untuk melanjutkan
            </p>
          </div>
          <LoginForm showDemo={demoKey !== null} />
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          &copy; {new Date().getFullYear()} Spart. All rights reserved.
        </p>
      </div>
    </div>
  );
}
