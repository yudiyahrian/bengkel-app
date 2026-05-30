"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { ProductDialog } from "./product-dialog";

export function AddProductButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm">
        <Plus className="w-4 h-4 mr-1.5" /> Tambah Produk
      </Button>
      <ProductDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
