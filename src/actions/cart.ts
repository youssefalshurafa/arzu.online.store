"use server";

import { z } from "zod";
import { db } from "@/lib/db";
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
    select: { id: true, stock: true, product: { select: { price: true, isActive: true } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));

  const lines: ValidatedCartLine[] = [];
  const removedVariantIds: string[] = [];
  let changed = false;

  for (const item of items) {
    const variant = byId.get(item.variantId);
    if (!variant || !variant.product.isActive || variant.stock <= 0) {
      removedVariantIds.push(item.variantId);
      changed = true;
      continue;
    }
    const maxQuantity = Math.min(variant.stock, MAX_QTY_PER_LINE);
    const quantity = Math.min(item.quantity, maxQuantity);
    if (quantity !== item.quantity || variant.product.price !== item.price) changed = true;
    lines.push({ variantId: item.variantId, price: variant.product.price, maxQuantity, quantity });
  }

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
