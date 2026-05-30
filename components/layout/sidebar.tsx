"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Car,
  Package,
  Wrench,
  FileText,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
  Gauge,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { useState } from "react";
import { toast } from "sonner";

interface SidebarProps {
  userName: string;
  userRole: string;
  userEmail: string;
}

const NAVIGATION = {
  admin: [
    {
      title: "Operasional",
      items: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        {
          href: "/customers",
          label: "Pelanggan",
          icon: Users,
        },
        {
          href: "/vehicles",
          label: "Kendaraan",
          icon: Car,
        },
        {
          href: "/invoices",
          label: "Invoice",
          icon: FileText,
        },
        {
          href: "/reminders",
          label: "Pengingat",
          icon: Bell,
        },
      ],
    },
    {
      title: "Master Data",
      items: [
        {
          href: "/products",
          label: "Produk",
          icon: Package,
        },
        {
          href: "/services",
          label: "Layanan",
          icon: Wrench,
        },
      ],
    },
    {
      title: "Administrasi",
      items: [
        {
          href: "/reports",
          label: "Laporan",
          icon: BarChart3,
        },
        // {
        //   href: "/users",
        //   label: "Pengguna",
        //   icon: ShieldCheck,
        // },
        // {
        //   href: "/settings",
        //   label: "Pengaturan",
        //   icon: Settings,
        // },
      ],
    },
  ],

  cashier: [
    {
      title: "Operasional",
      items: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        {
          href: "/customers",
          label: "Pelanggan",
          icon: Users,
        },
        {
          href: "/vehicles",
          label: "Kendaraan",
          icon: Car,
        },
        {
          href: "/invoices",
          label: "Invoice",
          icon: FileText,
        },
        {
          href: "/reminders",
          label: "Pengingat",
          icon: Bell,
        },
      ],
    },
  ],
};

export function Sidebar({ userName, userRole, userEmail }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups =
    NAVIGATION[userRole as keyof typeof NAVIGATION] ?? NAVIGATION.cashier;

  const handleLogout = async () => {
    await signOut();
    toast.success("Berhasil keluar");
    router.push("/login");
  };

  const NavContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border">
        <div className="w-9 h-9 rounded-xl bg-sidebar-primary flex items-center justify-center flex-shrink-0">
          <Gauge className="w-5 h-5 text-white" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold text-sidebar-foreground truncate">
            BengkelPro
          </p>
          <p className="text-xs text-sidebar-foreground/50 truncate">
            Workshop System
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {navGroups.map((group) => (
          <div key={group.title} className="mb-6">
            <p className="px-3 py-2 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">
              {group.title}
            </p>

            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active =
                  pathname === href || pathname.startsWith(href + "/");

                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group",
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />

                    <span className="flex-1 truncate">{label}</span>

                    {active && (
                      <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Info */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent">
          <div className="w-8 h-8 rounded-full bg-sidebar-primary/30 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-sidebar-primary-foreground">
              {userName.charAt(0).toUpperCase()}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-sidebar-foreground truncate">
              {userName}
            </p>

            <p className="text-xs text-sidebar-foreground/50 truncate capitalize">
              {userRole}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:bg-red-500/10 hover:text-red-400 transition-all duration-150"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col bg-sidebar border-r border-sidebar-border z-50">
        <NavContent />
      </aside>

      {/* Mobile Toggle */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-lg"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          "lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <NavContent />
      </aside>
    </>
  );
}
