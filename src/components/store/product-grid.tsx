import { ProductCard } from "./product-card";
import type { ProductCardData } from "@/lib/data/catalog";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type ProductGridProps = {
  products: ProductCardData[];
  locale: Locale;
  dict: Dictionary;
  preloadFirst?: number;
};

export function ProductGrid({ products, locale, dict, preloadFirst = 0 }: ProductGridProps) {
  const labels = { soldOut: dict.product.soldOut, sale: dict.product.sale };
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} locale={locale} labels={labels} preload={index < preloadFirst} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-3/4 rounded-xl bg-sand" />
          <div className="mt-3 h-4 w-3/4 rounded bg-sand" />
          <div className="mt-2 h-4 w-1/3 rounded bg-sand" />
          <div className="mt-3 flex gap-1.5">
            <div className="h-7 w-9 rounded-full bg-sand" />
            <div className="h-7 w-9 rounded-full bg-sand" />
            <div className="h-7 w-9 rounded-full bg-sand" />
          </div>
        </div>
      ))}
    </div>
  );
}
