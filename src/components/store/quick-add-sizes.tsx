"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart/store";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { cn } from "@/lib/utils";
import { trackAddToCart } from "@/lib/fbq";
import type { ProductCardData } from "@/lib/data/catalog";

/**
 * Size pills on product cards. Tapping an in-stock size adds one piece to the cart
 * (fast wholesale/retail browsing). Products with several colours per size link to
 * the product page instead, where the colour can be chosen.
 */
export function QuickAddSizes({ product, href }: { product: ProductCardData; href: string }) {
  const { dict } = useDictionary();
  const addItem = useCart((state) => state.addItem);

  const sizes = [...new Set(product.variants.map((v) => v.size))];
  const multiColour = sizes.length !== product.variants.length;

  return (
    <div className="mt-auto pt-1">
      <span className="sr-only">{dict.product.sizes}</span>
      <ul className="flex flex-wrap gap-1.5" aria-label={dict.product.sizes}>
        {sizes.map((size) => {
          const variants = product.variants.filter((v) => v.size === size);
          const inStock = variants.some((v) => v.stock > 0);
          const pillClass = cn(
            "ltr-nums inline-flex h-7 min-w-9 items-center justify-center rounded-full border px-2 text-[11px] font-medium transition-colors",
            inStock
              ? "border-line bg-surface text-ink hover:border-ink hover:bg-ink hover:text-white"
              : "cursor-not-allowed border-line/70 bg-sand/60 text-muted/60 line-through",
          );

          if (multiColour && inStock) {
            return (
              <li key={size}>
                <Link href={href} className={pillClass}>
                  {size}
                </Link>
              </li>
            );
          }

          const variant = variants[0];
          return (
            <li key={size}>
              <button
                type="button"
                disabled={!inStock}
                className={pillClass}
                title={inStock ? `${dict.product.quickAdd}: ${size}` : dict.product.outOfStock}
                aria-label={inStock ? `${dict.product.quickAdd} ${size}` : `${size} — ${dict.product.outOfStock}`}
                onClick={() => {
                  addItem({
                    variantId: variant.id,
                    productId: product.id,
                    slug: product.slug,
                    modelCode: product.modelCode,
                    titleEn: product.titleEn,
                    titleAr: product.titleAr,
                    size: variant.size,
                    color: variant.color,
                    price: product.price,
                    image: product.images[0] ?? null,
                    maxQuantity: variant.stock,
                  });
                  trackAddToCart(product, 1);
                }}
              >
                {size}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
