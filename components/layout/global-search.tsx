"use client";

import { useState, useEffect, useRef } from "react";
import { Search, User, Car, FileText, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  if (!open) {
    return (
      <button
        onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 50); }}
        className="flex items-center gap-2 h-8 px-3 text-xs text-muted-foreground bg-muted/60 hover:bg-muted border border-border rounded-lg transition-colors"
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Cari...</span>
        <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px]">
          Ctrl K
        </kbd>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Cari pelanggan, kendaraan, invoice..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query) {
                router.push(`/customers?search=${encodeURIComponent(query)}`);
                setOpen(false);
                setQuery("");
              }
            }}
          />
          <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2">
          <p className="px-3 py-2 text-xs text-muted-foreground font-medium">Pintasan</p>
          {[
            { icon: User, label: "Cari di Pelanggan", href: `/customers?search=${query}` },
            { icon: Car, label: "Cari di Kendaraan", href: `/vehicles?search=${query}` },
            { icon: FileText, label: "Cari di Invoice", href: `/invoices?search=${query}` },
          ].map(({ icon: Icon, label, href }) => (
            <button
              key={href}
              onClick={() => { router.push(href); setOpen(false); setQuery(""); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-accent transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon className="w-3.5 h-3.5 text-primary" />
              </div>
              <span>{label}</span>
              {query && <span className="ml-auto text-xs text-muted-foreground">"{query}"</span>}
            </button>
          ))}
        </div>

        <div className="px-4 py-2 border-t border-border bg-muted/30">
          <p className="text-xs text-muted-foreground">
            Tekan <kbd className="font-mono font-medium">Enter</kbd> untuk mencari • <kbd className="font-mono font-medium">Esc</kbd> untuk tutup
          </p>
        </div>
      </div>
    </div>
  );
}
