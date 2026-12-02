"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash, X } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { cartCount, cartSubtotal, useCart } from "@/lib/cart/store";
import { formatEGP } from "@/lib/format";
import { localePath } from "@/lib/i18n/config";
import { plural, t } from "@/lib/i18n/interpolate";
import type { ShippingSettings } from "@/lib/shipping-settings";
import { MAX_QTY_PER_LINE } from "@/lib/constants";
import { buttonClasses } from "@/components/ui/button";
import { ProductImage } from "./product-image";

export function CartDrawer({ shipping }: { shipping: ShippingSettings }) {
  const { dict, locale } = useDictionary();
  const { items, isOpen, hasHydrated, close, setQuantity, removeItem } = useCart();

  // Restore the persisted cart after hydration so server and client HTML match.
  useEffect(() => {
    if (!useCart.persist.hasHydrated()) void useCart.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  const lines = hasHydrated ? items : [];
  const count = cartCount(lines);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={dict.cart.title}>
      <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={close} />
      <aside className="absolute inset-y-0 inset-e-0 flex w-full max-w-md animate-slide-in-end flex-col bg-canvas shadow-2xl">
        <header className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="text-base font-semibold">
            {dict.cart.title}
            {count > 0 && <span className="ms-2 text-sm font-normal text-muted">({plural(count, dict.cart.itemsOne, dict.cart.items)})</span>}
          </h2>
          <button type="button" onClick={close} className="rounded-full p-2 hover:bg-sand" aria-label={dict.nav.close}>
            <X className="h-5 w-5" />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-muted" strokeWidth={1.2} />
            <p className="text-muted">{dict.cart.empty}</p>
            <Link href={localePath(locale, "/shop")} onClick={close} className={buttonClasses("outline")}>
              {dict.cart.emptyCta}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((line) => {
                const title = locale === "ar" ? line.titleAr : line.titleEn;
                const cap = Math.min(line.maxQuantity, MAX_QTY_PER_LINE);
                return (
                  <li key={line.variantId} className="flex gap-4 py-4">
                    <Link
                      href={localePath(locale, `/product/${line.slug}`)}
                      onClick={close}
                      className="relative aspect-3/4 w-20 shrink-0 overflow-hidden rounded-lg bg-sand"
                    >
                      <ProductImage src={line.image} alt={title} fill sizes="80px" className="object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{title}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            <span className="ltr-nums">#{line.modelCode}</span> · {dict.product.size}{" "}
                            <span className="ltr-nums">{line.size}</span>
                            {line.color ? ` · ${line.color}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(line.variantId)}
                          className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink"
                          aria-label={`${dict.cart.remove} ${title}`}
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-full border border-line bg-surface">
                          <button
                            type="button"
                            onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-sand"
                            aria-label={dict.cart.decrease}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="ltr-nums w-7 text-center text-sm">{line.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                            disabled={line.quantity >= cap}
                            title={line.quantity >= cap ? dict.cart.maxReached : undefined}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-sand disabled:opacity-30"
                            aria-label={dict.cart.increase}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-sm font-semibold">{formatEGP(line.price * line.quantity, locale)}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className="space-y-3 border-t border-line bg-surface px-5 py-5">
              <div className="flex items-center justify-between text-base">
                <span>{dict.cart.subtotal}</span>
                <span className="font-semibold">{formatEGP(cartSubtotal(lines), locale)}</span>
              </div>
              <p className="text-xs text-muted">
                {shipping.mode === "flat"
                  ? shipping.flatFee === 0
                    ? dict.cart.freeShippingNote
                    : t(dict.cart.flatShippingNote, { fee: formatEGP(shipping.flatFee, locale) })
                  : dict.cart.shippingNote}
              </p>
              <Link
                href={localePath(locale, "/checkout")}
                onClick={close}
                className={buttonClasses("primary", "lg", "w-full")}
              >
                {dict.cart.checkout}
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
