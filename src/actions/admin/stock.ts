"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { TAGS } from "@/lib/data/tags";
import { sortSizes } from "@/lib/constants";
import { returnStock, stockKey, stockScope, takeStock, type StockVariant } from "@/lib/stock";

/** Most pieces one line can change at once (a big wholesale order). */
const MAX_PIECES = 1000;

const adjustmentSchema = z.object({
  mode: z.enum(["sell", "restock"]),
  lines: z
    .array(z.object({ variantId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(MAX_PIECES) }))
    .min(1)
    .max(50),
});

export type StockAdjustment = z.input<typeof adjustmentSchema>;
/** One stock count after a change: e.g. #2701 sizes "S/M", 1 taken, 8 left. */
export type StockChange = { variantId: string; modelCode: string; sizes: string; quantity: number; stock: number };
export type AdjustStockResult = { ok: true; changes: StockChange[] } | { ok: false; error: string };

class NotEnoughStock extends Error {
  constructor(readonly key: string) {
    super("Not enough stock");
  }
}

type LoadedVariant = StockVariant & { size: string; product: { slug: string; modelCode: string } };

/** Current count and sizes of each stock count touched, e.g. "#2701 S/M" with 8 left. */
async function describe(variants: LoadedVariant[]) {
  const members = await db.productVariant.findMany({
    where: { OR: variants.map(stockScope) },
    select: { id: true, productId: true, stockGroup: true, size: true, stock: true },
  });
  const counts = new Map<string, { sizes: string[]; stock: number }>();
  for (const member of sortSizes(members)) {
    const key = stockKey(member);
    const count = counts.get(key);
    if (count) {
      count.sizes.push(member.size);
      count.stock = Math.min(count.stock, member.stock);
    } else {
      counts.set(key, { sizes: [member.size], stock: member.stock });
    }
  }
  return (variant: LoadedVariant) => {
    const count = counts.get(stockKey(variant)) ?? { sizes: [variant.size], stock: 0 };
    return { modelCode: variant.product.modelCode, sizes: count.sizes.join("/"), stock: count.stock };
  };
}

/**
 * Records stock that left or arrived outside the website: a sale in person, on social
 * media or wholesale ("sell"), or new pieces ("restock"). Linked sizes move together,
 * through the same conditional writes as checkout, and a sale is all-or-nothing: if one
 * size runs short, nothing changes.
 */
export async function adjustStock(input: StockAdjustment): Promise<AdjustStockResult> {
  await assertAdmin();
  const parsed = adjustmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: `Enter whole numbers from 1 to ${MAX_PIECES}.` };
  const { mode, lines } = parsed.data;

  const ids = [...new Set(lines.map((line) => line.variantId))];
  const variants = await db.productVariant.findMany({
    where: { id: { in: ids } },
    select: { id: true, productId: true, stockGroup: true, size: true, product: { select: { slug: true, modelCode: true } } },
  });
  if (variants.length !== ids.length) return { ok: false, error: "A size was changed or removed meanwhile. Reload the page and try again." };

  // Linked sizes share one count: add their quantities up so a group is changed once.
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  const totals = new Map<string, { variant: LoadedVariant; quantity: number }>();
  for (const line of lines) {
    const variant = byId.get(line.variantId)!;
    const key = stockKey(variant);
    const total = totals.get(key);
    if (total) total.quantity += line.quantity;
    else totals.set(key, { variant, quantity: line.quantity });
  }
  // Same order every time (like checkout), so two sales of the same sizes can't deadlock.
  const changes = [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, change]) => change);

  try {
    await db.$transaction(async (tx) => {
      for (const { variant, quantity } of changes) {
        if (mode === "restock") await returnStock(tx, variant, quantity);
        else if (!(await takeStock(tx, variant, quantity))) throw new NotEnoughStock(stockKey(variant));
      }
    });
  } catch (error) {
    if (!(error instanceof NotEnoughStock)) throw error;
    const short = changes.find((change) => stockKey(change.variant) === error.key)!;
    const { modelCode, sizes, stock } = (await describe([short.variant]))(short.variant);
    refresh(); // the screen's counts were out of date: show the real ones
    return {
      ok: false,
      error: `Only ${stock} left of #${modelCode} ${sizes}, so ${short.quantity} can't be taken. Nothing was changed.`,
    };
  }

  // Stock changed: refresh cached product data so the website shows the new availability.
  updateTag(TAGS.products);
  for (const slug of new Set(changes.map((change) => change.variant.product.slug))) updateTag(TAGS.product(slug));
  refresh();

  const counts = await describe(changes.map((change) => change.variant));
  return {
    ok: true,
    changes: changes.map(({ variant, quantity }) => ({ variantId: variant.id, quantity, ...counts(variant) })),
  };
}
