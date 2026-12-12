"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { stockKey } from "@/lib/stock";
import { MAX_QTY_PER_LINE } from "@/lib/constants";
import { cartLineSchema } from "@/lib/validation";
import { loadShippingZones, type ShippingZoneOption } from "@/lib/data/catalog";
import { loadShippingSettings } from "@/lib/data/settings";
import type { ShippingSettings } from "@/lib/shipping-settings";

export type ValidatedCartLine = {
  variantId: string;
  price: number;
  maxQuantity: number;
  quantity: number;
};

export type CartValidationResult = {
  lines: ValidatedCartLine[];
  removedVariantIds: string[];
  changed: boolean;
};

/**
 * Re-checks cart lines against the database: current price, stock and whether
 * the product is still sold. The client applies the result to its local cart.
 */
export async function validateCart(input: { variantId: string; quantity: number; price: number }[]): Promise<CartValidationResult> {
  const parsed = z
    .array(cartLineSchema.extend({ price: z.number().int().min(0) }))
    .max(50)
    .safeParse(input);
  if (!parsed.success) return { lines: [], removedVariantIds: [], changed: false };

  const items = parsed.data;
  const variants = await db.productVariant.findMany({
    where: { id: { in: items.map((i) => i.variantId) } },
    select: { id: true, productId: true, stockGroup: true, stock: true, product: { select: { price: true, isActive: true } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));

  // Linked sizes share one count (1×S + 1×M uses 2), so stock is tracked per stock key,
  // filled line by line in cart order.
  const used = new Map<string, number>();
  const kept: { item: (typeof items)[number]; key: string; stock: number; price: number; quantity: number }[] = [];
  const removedVariantIds: string[] = [];
  let changed = false;

  for (const item of items) {
    const variant = byId.get(item.variantId);
    const key = variant ? stockKey(variant) : "";
    const left = variant ? variant.stock - (used.get(key) ?? 0) : 0;
    if (!variant || !variant.product.isActive || left <= 0) {
      removedVariantIds.push(item.variantId);
      changed = true;
      continue;
    }
    const quantity = Math.min(item.quantity, left, MAX_QTY_PER_LINE);
    used.set(key, (used.get(key) ?? 0) + quantity);
    kept.push({ item, key, stock: variant.stock, price: variant.product.price, quantity });
  }

  const lines: ValidatedCartLine[] = kept.map(({ item, key, stock, price, quantity }) => {
    // Room for this line = the shared count minus what its linked sizes in the cart already take.
    const maxQuantity = Math.min(stock - (used.get(key)! - quantity), MAX_QTY_PER_LINE);
    if (quantity !== item.quantity || price !== item.price) changed = true;
    return { variantId: item.variantId, price, maxQuantity, quantity };
  });

  return { lines, removedVariantIds, changed };
}

/**
 * Current shipping rate and governorates, read fresh. The checkout page calls this
 * each time it is shown, because the browser may reuse a page rendered minutes ago.
 */
export async function getCheckoutShipping(): Promise<{ shipping: ShippingSettings; zones: ShippingZoneOption[] }> {
  const [shipping, zones] = await Promise.all([loadShippingSettings(), loadShippingZones()]);
  return { shipping, zones };
}
