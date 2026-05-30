"use client";

import { useState } from "react";
import { useReactTable, getCoreRowModel, flexRender, type ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { Edit, Trash2, Search, ChevronLeft, ChevronRight, AlertTriangle, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductDialog } from "./product-dialog";
import { StockAdjustDialog } from "./stock-adjust-dialog";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { deleteProduct } from "@/actions/products";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Product, PaginatedResponse } from "@/types";

interface ProductTableProps {
  data: PaginatedResponse<Product>;
  search: string;
  category: string;
  categories: string[];
}

export function ProductTable({ data, search: initialSearch, category: initialCategory, categories }: ProductTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: "Nama Produk",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.stock <= row.original.minimumStock && (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          )}
          <div>
            <p className="font-medium text-sm">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">{row.original.category || "Umum"}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "stock",
      header: "Stok",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className={cn(
            "font-semibold text-sm",
            row.original.stock <= row.original.minimumStock ? "text-red-600 dark:text-red-400" : "text-foreground"
          )}>
            {row.original.stock}
          </span>
          <span className="text-xs text-muted-foreground">{row.original.unit}</span>
          <span className="text-xs text-muted-foreground">(min: {row.original.minimumStock})</span>
        </div>
      ),
    },
    {
      accessorKey: "costPrice",
      header: "Harga Beli",
      cell: ({ row }) => <span className="text-sm">{formatCurrency(row.original.costPrice)}</span>,
    },
    {
      accessorKey: "sellingPrice",
      header: "Harga Jual",
      cell: ({ row }) => <span className="text-sm font-semibold">{formatCurrency(row.original.sellingPrice)}</span>,
    },
    {
      id: "margin",
      header: "Margin",
      cell: ({ row }) => {
        const cost = parseFloat(row.original.costPrice);
        const sell = parseFloat(row.original.sellingPrice);
        const margin = sell > 0 ? (((sell - cost) / sell) * 100).toFixed(1) : "0";
        return (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {margin}%
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Tambah/kurangi stok" onClick={() => setStockProduct(row.original)}>
            <Plus className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditProduct(row.original)}>
            <Edit className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(row.original.id)}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const table = useReactTable({ data: data.data, columns, getCoreRowModel: getCoreRowModel() });

  const handleSearch = (value: string) => {
    setSearch(value);
    const params = new URLSearchParams();
    if (value) params.set("search", value);
    if (initialCategory) params.set("category", initialCategory);
    params.set("page", "1");
    router.push(`/products?${params.toString()}`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await deleteProduct(deleteId);
    if (result.success) { toast.success(result.message); router.refresh(); }
    else toast.error(result.error);
    setDeleteId(null);
  };

  const lowStockCount = data.data.filter((p) => p.stock <= p.minimumStock).length;

  return (
    <div className="space-y-4">
      {lowStockCount > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-200 dark:border-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-700 dark:text-amber-400">
            <span className="font-semibold">{lowStockCount} produk</span> stoknya menipis atau habis
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <Button
            variant={!initialCategory ? "default" : "outline"}
            size="sm"
            onClick={() => router.push("/products")}
          >Semua</Button>
          {categories.map((c) => (
            <Button
              key={c}
              variant={initialCategory === c ? "default" : "outline"}
              size="sm"
              onClick={() => router.push(`/products?category=${encodeURIComponent(c)}`)}
            >{c}</Button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground self-center ml-auto">{data.total} produk</p>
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
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-muted-foreground">Tidak ada produk</td></tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className={cn("hover:bg-muted/30 transition-colors", row.original.stock <= row.original.minimumStock && "bg-amber-500/5")}>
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
          <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => router.push(`/products?page=${data.page - 1}&search=${search}`)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground px-2">{data.page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={data.page >= data.totalPages} onClick={() => router.push(`/products?page=${data.page + 1}&search=${search}`)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {editProduct && (
        <ProductDialog product={editProduct} open={!!editProduct} onOpenChange={(o) => !o && setEditProduct(null)} />
      )}
      {stockProduct && (
        <StockAdjustDialog product={stockProduct} open={!!stockProduct} onOpenChange={(o) => !o && setStockProduct(null)} />
      )}
      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={handleDelete}
        title="Hapus Produk"
        description="Produk yang dihapus tidak dapat dipulihkan."
      />
    </div>
  );
}
