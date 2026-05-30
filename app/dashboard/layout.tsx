import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth-server";
import { Sidebar } from "@/components/layout/sidebar";
import { HeaderBar } from "@/components/layout/header-bar";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        userName={session.user.name}
        userRole={session.user.role as string || "cashier"}
        userEmail={session.user.email}
      />
      <div className="lg:pl-60 flex flex-col min-h-screen">
        <HeaderBar title="BengkelPro" />
        <main className="flex-1 p-4 lg:p-6 animate-in">
          {children}
        </main>
      </div>
    </div>
  );
}
