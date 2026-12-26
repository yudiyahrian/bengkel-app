import {
  TrendingUp, DollarSign, Receipt, AlertCircle,
  Car, BarChart3, TrendingDown,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface DashboardStatsProps {
  stats: {
    todayTransactions: number;
    todayRevenue: number;
    /** Empty for a cashier */
    todayProfit: number | null;
    monthlyRevenue: number;
    monthlyProfit: number | null;
    unpaidInvoices: number;
    monthlyTransactions: number;
  };
}

export function DashboardStats({ stats }: DashboardStatsProps) {
  const cards = [
    {
      label: "Transaksi Hari Ini",
      value: stats.todayTransactions.toString(),
      icon: Receipt,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      suffix: "transaksi",
    },
    {
      label: "Pendapatan Hari Ini",
      value: formatCurrency(stats.todayRevenue),
      icon: DollarSign,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    stats.todayProfit !== null && {
      label: "Profit Hari Ini",
      value: formatCurrency(stats.todayProfit),
      icon: TrendingUp,
      color: "text-violet-500",
      bg: "bg-violet-500/10",
    },
    {
      label: "Pendapatan Bulan Ini",
      value: formatCurrency(stats.monthlyRevenue),
      icon: BarChart3,
      color: "text-cyan-500",
      bg: "bg-cyan-500/10",
      sub: `${stats.monthlyTransactions} transaksi`,
    },
    stats.monthlyProfit !== null && {
      label: "Profit Bulan Ini",
      value: formatCurrency(stats.monthlyProfit),
      icon: TrendingUp,
      color: "text-indigo-500",
      bg: "bg-indigo-500/10",
    },
    {
      label: "Invoice Belum Bayar",
      value: stats.unpaidInvoices.toString(),
      icon: AlertCircle,
      color: "text-red-500",
      bg: "bg-red-500/10",
      urgent: stats.unpaidInvoices > 0,
      suffix: "invoice",
    },
  ].filter((card) => card !== false);

  return (
    <div
      className={`grid grid-cols-2 gap-3 ${cards.length > 4 ? "sm:grid-cols-3 xl:grid-cols-6" : "xl:grid-cols-4"}`}
    >
      {cards.map((card) => (
        <div key={card.label} className={`stat-card ${card.urgent ? "border-red-200 dark:border-red-900/50" : ""}`}>
          <div className="flex items-start justify-between gap-2 mb-3">
            <p className="text-xs font-medium text-muted-foreground leading-tight">{card.label}</p>
            <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center flex-shrink-0`}>
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
          </div>
          <p className={`text-lg font-bold tracking-tight ${card.urgent ? "text-red-600 dark:text-red-400" : "text-foreground"}`}>
            {card.value}
          </p>
          {card.suffix && (
            <p className="text-xs text-muted-foreground mt-0.5">{card.suffix}</p>
          )}
          {card.sub && (
            <p className="text-xs text-muted-foreground mt-0.5">{card.sub}</p>
          )}
        </div>
      ))}
    </div>
  );
}
