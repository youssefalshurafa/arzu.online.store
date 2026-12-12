import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Linked sizes: variants of one product with the same non-null `stockGroup` are one
 * physical piece (e.g. S and M) and share one stock count. Every size of a group keeps
 * the same `stock` value, so storefront reads need no changes; every write goes through
 * these helpers so the whole group moves together.
 */
export type StockVariant = { id: string; productId: string; stockGroup: string | null };

/** A transaction client (or the db): only what these helpers use, so the extended client fits. */
type Db = {
  productVariant: {
    count(args: { where: Prisma.ProductVariantWhereInput }): PromiseLike<number>;
    updateMany(args: {
      where: Prisma.ProductVariantWhereInput;
      data: Prisma.ProductVariantUpdateManyMutationInput;
    }): PromiseLike<{ count: number }>;
  };
};

/** The variants that share stock with this one: its linked group, or just itself. */
export function stockScope(variant: StockVariant): Prisma.ProductVariantWhereInput {
  return variant.stockGroup ? { productId: variant.productId, stockGroup: variant.stockGroup } : { id: variant.id };
}

/** One key per stock count, for adding up quantities of linked sizes. */
export function stockKey(variant: StockVariant): string {
  return variant.stockGroup ? `${variant.productId}:${variant.stockGroup}` : variant.id;
}

/**
 * Takes `quantity` from the shared count, only if every size in the group has at least
 * that much. Returns false otherwise; the caller must then abort its transaction, which
 * also undoes a partial update.
 */
export async function takeStock(tx: Db, variant: StockVariant, quantity: number): Promise<boolean> {
  const scope = stockScope(variant);
  const members = await tx.productVariant.count({ where: scope });
  const updated = await tx.productVariant.updateMany({
    where: { ...scope, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  return members > 0 && updated.count === members;
}

/** Puts `quantity` back on the shared count (e.g. a cancelled order). */
export async function returnStock(tx: Db, variant: StockVariant, quantity: number): Promise<void> {
  await tx.productVariant.updateMany({ where: stockScope(variant), data: { stock: { increment: quantity } } });
}

type ListedVariant = StockVariant & { size: string; stock: number };
export type StockEntry<V extends ListedVariant> = { key: string; sizes: string[]; stock: number; linked: boolean; variants: V[] };

/**
 * Variants as stock counts, for admin lists: linked sizes become one entry (e.g. "S/M 10")
 * so a group is shown and counted once. Keeps the order of first appearance.
 */
export function stockEntries<V extends ListedVariant>(variants: V[]): StockEntry<V>[] {
  const entries = new Map<string, StockEntry<V>>();
  for (const variant of variants) {
    const key = stockKey(variant);
    const entry = entries.get(key);
    if (entry) {
      entry.sizes.push(variant.size);
      entry.variants.push(variant);
      entry.stock = Math.min(entry.stock, variant.stock);
    } else {
      entries.set(key, { key, sizes: [variant.size], stock: variant.stock, linked: Boolean(variant.stockGroup), variants: [variant] });
    }
  }
  return [...entries.values()];
}
