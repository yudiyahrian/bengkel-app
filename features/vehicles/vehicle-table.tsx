"use client";

import { useState } from "react";
import { useReactTable, getCoreRowModel, flexRender, type ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { Edit, Trash2, Search, ChevronLeft, ChevronRight, Eye, Car, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { deleteVehicle } from "@/actions/vehicles";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";
import { VehicleDialog } from "./vehicle-dialog";
import type { Vehicle, Customer, PaginatedResponse } from "@/types";

interface VehicleTableProps {
  data: PaginatedResponse<Vehicle>;
  search: string;
  customers: Customer[];
}

export function VehicleTable({ data, search: initialSearch, customers }: VehicleTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const columns: ColumnDef<Vehicle>[] = [
    {
      accessorKey: "plateNumber",
      header: "No. Plat",
      cell: ({ row }) => (
        <span className="font-mono font-bold text-sm tracking-wide">{row.original.plateNumber}</span>
      ),
    },
    {
      id: "vehicle",
      header: "Kendaraan",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{row.original.brand} {row.original.model}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.year && `${row.original.year} · `}{row.original.color || ""}
          </p>
        </div>
      ),
    },
    {
      id: "customer",
      header: "Pemilik",
      cell: ({ row }) => (
        <div>
          <p className="text-sm">{(row.original as any).customer?.fullName || "-"}</p>
          <p className="text-xs text-muted-foreground">{(row.original as any).customer?.phoneNumber || ""}</p>
        </div>
      ),
    },
    {
      accessorKey: "mileage",
      header: "KM",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.mileage ? `${row.original.mileage.toLocaleString("id-ID")} km` : "-"}
        </span>
      ),
    },
    {
      accessorKey: "lastServiceDate",
      header: "Servis Terakhir",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.original.lastServiceDate)}</span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href={`/vehicles/${row.original.id}`}><Eye className="w-3.5 h-3.5" /></Link>
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditVehicle(row.original)}>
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
    params.set("page", "1");
    router.push(`/vehicles?${params.toString()}`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await deleteVehicle(deleteId);
    if (result.success) { toast.success(result.message); router.refresh(); }
    else toast.error(result.error);
    setDeleteId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari plat, merek, model..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground ml-auto">{data.total} kendaraan</p>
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
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-muted-foreground">
                <Car className="w-8 h-8 mx-auto mb-2 opacity-30" />
                Tidak ada kendaraan ditemukan
              </td></tr>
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
          <Button variant="outline" size="sm" disabled={data.page <= 1} onClick={() => router.push(`/vehicles?page=${data.page - 1}&search=${search}`)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground px-2">{data.page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={data.page >= data.totalPages} onClick={() => router.push(`/vehicles?page=${data.page + 1}&search=${search}`)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {editVehicle && (
        <VehicleDialog
          vehicle={editVehicle}
          customers={customers}
          open={!!editVehicle}
          onOpenChange={(o) => !o && setEditVehicle(null)}
        />
      )}
      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={handleDelete}
        title="Hapus Kendaraan"
        description="Kendaraan yang dihapus beserta histori servicenya tidak dapat dipulihkan."
      />
    </div>
  );
}
