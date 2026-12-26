import Link from "next/link";
import { Package, AlertTriangle, ArrowRight } from "lucide-react";
import type { Product } from "@/types";

interface LowStockWidgetProps {
  products: Product[];
  /** Only an admin can open the product page */
  canEdit: boolean;
}

export function LowStockWidget({ products, canEdit }: LowStockWidgetProps) {
  return (
    <div className="bg-card rounded-xl border border-border">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-foreground text-sm">Stok Menipis</h3>
          {products.length > 0 && (
            <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium bg-amber-500/10 text-amber-600">
              {products.length}
            </span>
          )}
        </div>
        {canEdit && (
          <Link href="/products" className="flex items-center gap-1 text-xs text-primary hover:underline font-medium">
            Produk <ArrowRight className="w-3 h-3" />
          </Link>
        )}
      </div>

      {products.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground text-xs">
          Semua stok mencukupi
        </div>
      ) : (
        <div className="divide-y divide-border">
          {products.slice(0, 5).map((product) => (
            <div key={product.id} className="px-4 py-3 flex items-center gap-3">
              <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.category || "Umum"}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs font-bold text-red-600 dark:text-red-400">
                  {product.stock} {product.unit}
                </p>
                <p className="text-xs text-muted-foreground">min. {product.minimumStock}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
