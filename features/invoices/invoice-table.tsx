"use client";

import { useState, useTransition } from "react";
import { useReactTable, getCoreRowModel, flexRender, type ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { Eye, Trash2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { deleteInvoice } from "@/actions/invoices";
import { formatCurrency, formatDateTime, getPaymentStatusLabel } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Invoice, PaginatedResponse, PaymentStatus } from "@/types";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "Semua", value: "" },
  { label: "Belum Bayar", value: "unpaid" },
  { label: "DP", value: "dp" },
  { label: "Lunas", value: "paid" },
];

interface InvoiceTableProps {
  data: PaginatedResponse<Invoice>;
  search: string;
  status?: PaymentStatus;
  canDelete: boolean;
}

export function InvoiceTable({ data, search: initialSearch, status: initialStatus, canDelete }: InvoiceTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /** Opens the list with one thing changed and everything else as it is */
  const show = (change: { search?: string; status?: string; page?: string }) => {
    const params = new URLSearchParams({
      search,
      status: initialStatus ?? "",
      page: "1",
      ...change,
    });
    startTransition(() => router.push(`/invoices?${params}`));
  };

  const columns: ColumnDef<Invoice>[] = [
    {
      accessorKey: "invoiceNumber",
      header: "No. Invoice",
      cell: ({ row }) => (
        <span className="font-mono text-sm font-semibold text-primary">{row.original.invoiceNumber}</span>
      ),
    },
    {
      id: "customer",
      header: "Pelanggan",
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium">{row.original.customer?.fullName}</p>
          <p className="text-xs text-muted-foreground">{row.original.vehicle?.plateNumber}</p>
        </div>
      ),
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => <span className="font-semibold text-sm">{formatCurrency(row.original.total)}</span>,
    },
    {
      accessorKey: "paymentStatus",
      header: "Status",
      cell: ({ row }) => (
        <span className={cn(
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
          row.original.paymentStatus === "paid" && "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900",
          row.original.paymentStatus === "dp" && "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900",
          row.original.paymentStatus === "unpaid" && "bg-red-500/10 text-red-600 border-red-200 dark:border-red-900",
        )}>
          {getPaymentStatusLabel(row.original.paymentStatus)}
        </span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Tanggal",
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatDateTime(row.original.createdAt)}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href={`/invoices/${row.original.id}`}><Eye className="w-3.5 h-3.5" /></Link>
          </Button>
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={() => setDeleteId(row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const table = useReactTable({ data: data.data, columns, getCoreRowModel: getCoreRowModel() });

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await deleteInvoice(deleteId);
    if (result.success) { toast.success(result.message); router.refresh(); }
    else toast.error(result.error);
    setDeleteId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor invoice..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              show({ search: e.target.value });
            }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={initialStatus === f.value || (!initialStatus && !f.value) ? "default" : "outline"}
              size="sm"
              onClick={() => show({ status: f.value })}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground self-center ml-auto">{data.total} invoice</p>
      </div>

      <div className="data-table-container">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th key={h.id} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-muted-foreground">Tidak ada invoice ditemukan</td></tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {Math.min((data.page - 1) * data.pageSize + 1, data.total)}–{Math.min(data.page * data.pageSize, data.total)} dari {data.total}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={data.page <= 1}
            onClick={() => show({ page: String(data.page - 1) })}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground px-2">{data.page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={data.page >= data.totalPages}
            onClick={() => show({ page: String(data.page + 1) })}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        title="Hapus Invoice"
        description="Invoice yang dihapus tidak dapat dipulihkan. Produk di invoice ini kembali ke stok."
      />
    </div>
  );
}
