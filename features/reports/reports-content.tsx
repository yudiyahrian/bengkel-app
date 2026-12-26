"use client";

import { useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp, DollarSign, BarChart3 } from "lucide-react";
import { toast } from "sonner";

type ChartPoint = {
  date: string;
  revenue: number;
  profit: number | null;
  transactions: number;
};

interface ReportsContentProps {
  chart7: ChartPoint[];
  chart30: ChartPoint[];
  chart90: ChartPoint[];
}

const RANGES = [
  { label: "7 Hari", key: "7" },
  { label: "30 Hari", key: "30" },
  { label: "90 Hari", key: "90" },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl shadow-xl p-3 min-w-[180px]">
      <p className="text-xs font-semibold text-foreground mb-2">
        {formatDate(label)}
      </p>
      {payload.map((p: any) => (
        <div
          key={p.dataKey}
          className="flex items-center justify-between gap-4 text-xs"
        >
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: p.color }}
            />
            {p.name}
          </span>
          <span className="font-semibold">
            {p.dataKey === "transactions" ? p.value : formatCurrency(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

export function ReportsContent({
  chart7,
  chart30,
  chart90,
}: ReportsContentProps) {
  const [range, setRange] = useState<"7" | "30" | "90">("30");

  const dataMap = { "7": chart7, "30": chart30, "90": chart90 };
  const data = dataMap[range];

  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);
  const totalProfit = data.reduce((s, d) => s + (d.profit ?? 0), 0);
  const totalTx = data.reduce((s, d) => s + d.transactions, 0);
  const avgMargin =
    totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0";

  const handleExcelExport = async () => {
    try {
      const XLSX = await import("xlsx");
      const wsData = [
        ["Tanggal", "Pendapatan (Rp)", "Profit (Rp)", "Transaksi"],
        ...data.map((d) => [
          formatDate(d.date),
          d.revenue,
          d.profit,
          d.transactions,
        ]),
        [],
        ["TOTAL", totalRevenue, totalProfit, totalTx],
      ];
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      ws["!cols"] = [{ wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 12 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan");
      XLSX.writeFile(wb, `laporan-workshop-${range}hari.xlsx`);
      toast.success("Excel berhasil diunduh");
    } catch (e) {
      toast.error("Gagal mengunduh Excel");
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: `Total Pendapatan (${range} hari)`,
            value: formatCurrency(totalRevenue),
            icon: DollarSign,
            color: "text-blue-500",
            bg: "bg-blue-500/10",
          },
          {
            label: `Total Profit (${range} hari)`,
            value: formatCurrency(totalProfit),
            icon: TrendingUp,
            color: "text-emerald-500",
            bg: "bg-emerald-500/10",
          },
          {
            label: `Margin Rata-rata`,
            value: `${avgMargin}%`,
            icon: BarChart3,
            color: "text-violet-500",
            bg: "bg-violet-500/10",
          },
        ].map((card) => (
          <div key={card.label} className="stat-card">
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <div
                className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}
              >
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <p className="text-xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Chart controls */}
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="font-semibold">Tren Pendapatan & Profit</h3>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {RANGES.map((r) => (
                <Button
                  key={r.key}
                  size="sm"
                  variant={range === r.key ? "default" : "outline"}
                  onClick={() => setRange(r.key as typeof range)}
                >
                  {r.label}
                </Button>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={handleExcelExport}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Excel
            </Button>
          </div>
        </div>

        {data.length === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">
            Belum ada data transaksi
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart
              data={data}
              margin={{ top: 5, right: 5, bottom: 0, left: 0 }}
            >
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                className="stroke-border"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => {
                  const d = new Date(v);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
                interval="preserveStartEnd"
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                width={50}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Pendapatan"
                stroke="#7c3aed"
                strokeWidth={2}
                fill="url(#revGrad)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
              <Area
                type="monotone"
                dataKey="profit"
                name="Profit"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#profGrad)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Transactions bar chart */}
      <div className="bg-card rounded-xl border border-border p-5 space-y-4">
        <h3 className="font-semibold">Volume Transaksi Harian</h3>
        {data.length === 0 ? (
          <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
            Belum ada data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={data}
              margin={{ top: 5, right: 5, bottom: 0, left: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                className="stroke-border"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => {
                  const d = new Date(v);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
                interval="preserveStartEnd"
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                width={30}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="transactions"
                name="Transaksi"
                fill="#7c3aed"
                radius={[4, 4, 0, 0]}
                opacity={0.8}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
