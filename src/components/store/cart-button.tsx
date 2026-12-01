"use client";

import { ShoppingBag } from "lucide-react";
import { cartCount, useCart } from "@/lib/cart/store";
import { useDictionary } from "@/components/providers/dictionary-provider";

export function CartButton() {
  const { dict } = useDictionary();
  const count = useCart((state) => (state.hasHydrated ? cartCount(state.items) : 0));
  const open = useCart((state) => state.open);

  return (
    <button
      type="button"
      onClick={open}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-sand"
      aria-label={`${dict.nav.cart} (${count})`}
    >
      <ShoppingBag className="h-5 w-5" strokeWidth={1.6} />
      {count > 0 && (
        <span className="ltr-nums absolute -top-0.5 inset-e-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[10px] font-semibold text-white">
          {count}
        </span>
      )}
    </button>
  );
}
