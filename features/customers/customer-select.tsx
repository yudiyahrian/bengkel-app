"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { searchCustomers } from "@/actions/customers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CustomerChoice } from "@/types";

interface CustomerSelectProps {
  value: string;
  onChange: (customerId: string) => void;
  /** Who is chosen from the start, such as the owner of a vehicle */
  initial?: CustomerChoice;
}

/** Offers the newest customers, and finds all others by name or phone number */
export function CustomerSelect({ value, onChange, initial }: CustomerSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<CustomerChoice[] | null>(null);
  const [chosen, setChosen] = useState(initial);

  useEffect(() => {
    if (!open) return;

    let outdated = false;
    const timer = setTimeout(
      async () => {
        try {
          const list = await searchCustomers(search);
          if (!outdated) setFound(list);
        } catch {
          if (!outdated) toast.error("Daftar pelanggan gagal dimuat. Coba lagi.");
        }
      },
      search ? 250 : 0,
    );

    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [open, search]);

  // The select loses its value when the chosen customer is not in the list
  const options = [...(found ?? [])];
  if (chosen && !options.some((it) => it.id === chosen.id)) {
    options.unshift(chosen);
  }

  return (
    <Select
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        setSearch("");
      }}
      value={value}
      onValueChange={(id) => {
        setChosen(options.find((it) => it.id === id));
        onChange(id);
      }}
    >
      <SelectTrigger>
        <SelectValue placeholder="Pilih pelanggan..." />
      </SelectTrigger>
      <SelectContent>
        <div className="sticky -top-1 z-10 bg-popover p-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              placeholder="Cari pelanggan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              // Otherwise the list takes each letter to jump to a customer
              onKeyDown={(e) => e.key.length === 1 && e.stopPropagation()}
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted rounded-md outline-none"
            />
          </div>
        </div>
        {options.map((it) => (
          <SelectItem key={it.id} value={it.id}>
            {it.fullName} – {it.phoneNumber}
          </SelectItem>
        ))}
        {options.length === 0 && (
          <p className="px-2 py-3 text-center text-sm text-muted-foreground">
            {found ? "Pelanggan tidak ditemukan" : "Memuat..."}
          </p>
        )}
      </SelectContent>
    </Select>
  );
}
