"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { useCart } from "@/lib/cart/store";
import { MAX_QTY_PER_LINE } from "@/lib/constants";
import { t } from "@/lib/i18n/interpolate";
import { cn } from "@/lib/utils";
import { trackAddToCart } from "@/lib/fbq";
import { Button } from "@/components/ui/button";
import { SizeGuideButton } from "./size-guide";
import { RestockNotify } from "./restock-notify";
import type { ProductDetail } from "@/lib/data/catalog";

const LOW_STOCK_NOTICE = 5;

type PurchaseProduct = Pick<
  ProductDetail,
  "id" | "slug" | "modelCode" | "titleEn" | "titleAr" | "price" | "images" | "variants" | "sizeGuide"
>;

export function ProductPurchase({ product }: { product: PurchaseProduct }) {
  const { dict } = useDictionary();
  const addItem = useCart((state) => state.addItem);

  const colors = useMemo(
    () => [...new Set(product.variants.map((v) => v.color).filter((c): c is string => Boolean(c)))],
    [product.variants],
  );
  const [color, setColor] = useState<string | null>(colors[0] ?? null);
  const variantsForColor = product.variants.filter((v) => (colors.length ? v.color === color : true));

  const onlyOneSize = variantsForColor.length === 1;
  // A single size is preselected, even when sold out (then "Notify me" shows straight away).
  const [variantId, setVariantId] = useState<string | null>(onlyOneSize ? (variantsForColor[0]?.id ?? null) : null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  const selected = variantsForColor.find((v) => v.id === variantId) ?? null;
  const maxQty = selected ? Math.min(selected.stock, MAX_QTY_PER_LINE) : MAX_QTY_PER_LINE;
  const allSoldOut = product.variants.every((v) => v.stock <= 0);
  // Sold-out sizes can still be chosen, to ask for a message when they're back.
  const selectedSoldOut = selected !== null && selected.stock <= 0;
  const showNotify = selectedSoldOut || (!selected && variantsForColor.every((v) => v.stock <= 0));

  const add = () => {
    if (!selected) {
      setError(dict.product.chooseSizeFirst);
      return;
    }
    addItem(
      {
        variantId: selected.id,
        productId: product.id,
        slug: product.slug,
        modelCode: product.modelCode,
        titleEn: product.titleEn,
        titleAr: product.titleAr,
        size: selected.size,
        color: selected.color,
        price: product.price,
        image: product.images[0] ?? null,
        maxQuantity: selected.stock,
      },
      quantity,
    );
    trackAddToCart(product, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <div className="space-y-6">
      {colors.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{color}</legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setVariantId(null);
                  setQuantity(1);
                }}
                aria-pressed={c === color}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm",
                  c === color ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <div className="mb-2 flex items-center justify-between">
          <legend className="text-sm font-medium">
            {dict.product.size}
            {selected && <span className="ltr-nums ms-2 text-muted">{selected.size}</span>}
          </legend>
          <SizeGuideButton guide={product.sizeGuide} sizes={variantsForColor.map((v) => v.size)} />
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={dict.product.selectSize}>
          {variantsForColor.map((variant) => {
            const out = variant.stock <= 0;
            const isSelected = variant.id === variantId;
            return (
              <button
                key={variant.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={out ? `${variant.size} · ${dict.product.outOfStock}` : undefined}
                onClick={() => {
                  setVariantId(variant.id);
                  setQuantity((q) => Math.min(q, Math.max(1, Math.min(variant.stock, MAX_QTY_PER_LINE))));
                  setError(null);
                }}
                title={out ? dict.product.outOfStock : undefined}
                className={cn(
                  "ltr-nums relative h-12 min-w-16 rounded-xl border px-4 text-sm font-medium transition-colors",
                  isSelected && !out && "border-ink bg-ink text-white",
                  !isSelected && !out && "border-line bg-surface hover:border-ink",
                  out && "bg-sand/60 line-through",
                  out && (isSelected ? "border-ink text-ink" : "border-line text-muted/60 hover:border-muted"),
                )}
              >
                {variant.size}
              </button>
            );
          })}
        </div>
        <p className="mt-2 min-h-5 text-sm" aria-live="polite">
          {error ? (
            <span className="text-danger">{error}</span>
          ) : selectedSoldOut ? (
            <span className="text-muted">{dict.product.outOfStock}</span>
          ) : selected ? (
            selected.stock <= LOW_STOCK_NOTICE ? (
              <span className="text-rose-dark">{t(dict.product.onlyLeft, { count: selected.stock })}</span>
            ) : (
              <span className="text-success">{dict.product.inStock}</span>
            )
          ) : null}
        </p>
      </fieldset>

      {showNotify ? (
        <RestockNotify
          key={selected?.id ?? "none"}
          variant={selected ? { id: selected.id, size: selected.size } : null}
          onNeedSize={() => setError(dict.product.chooseSizeFirst)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex h-12 items-center rounded-full border border-line bg-surface" aria-label={dict.product.quantity}>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-12 w-11 items-center justify-center rounded-full hover:bg-sand disabled:opacity-30"
              disabled={quantity <= 1}
              aria-label={dict.cart.decrease}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="ltr-nums w-8 text-center text-sm font-medium" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              className="flex h-12 w-11 items-center justify-center rounded-full hover:bg-sand disabled:opacity-30"
              disabled={quantity >= maxQty}
              aria-label={dict.cart.increase}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <Button type="button" size="lg" className="h-12 flex-1" onClick={add} disabled={allSoldOut}>
            {allSoldOut ? (
              dict.product.soldOut
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4" /> {dict.product.added}
              </>
            ) : (
              dict.product.addToCart
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
