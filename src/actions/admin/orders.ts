"use server";

import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { returnStock, takeStock } from "@/lib/stock";
import { assertAdmin } from "@/lib/auth-guard";
import { TAGS } from "@/lib/data/tags";
import { ORDER_STATUSES } from "@/lib/constants";
import type { OrderStatus } from "@/generated/prisma/enums";

export type OrderStatusState = { error?: string; savedAt?: number };

class StockError extends Error {}

/**
 * Changes an order's status and keeps inventory in sync:
 * - moving to CANCELLED returns the items to stock;
 * - moving out of CANCELLED takes them from stock again (fails if not enough).
 * Stock was deducted when the order was placed.
 */
export async function updateOrderStatus(orderId: string, _prev: OrderStatusState, formData: FormData): Promise<OrderStatusState> {
  await assertAdmin();

  const next = String(formData.get("status") ?? "") as OrderStatus;
  if (!ORDER_STATUSES.includes(next)) return { error: "Unknown status" };

  let stockChangedSlugs: string[] = [];

  try {
    stockChangedSlugs = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          status: true,
          paymentMethod: true,
          items: {
            select: {
              quantity: true,
              size: true,
              titleEn: true,
              product: { select: { slug: true } },
              variant: { select: { id: true, productId: true, stockGroup: true } },
            },
          },
        },
      });
      if (!order) throw new StockError("Order not found");
      if (order.status === next) return [];

      const lines = order.items
        .filter((item) => item.variant)
        .sort((a, b) => a.variant!.id.localeCompare(b.variant!.id));
      const slugs = lines.map((item) => item.product?.slug).filter((s): s is string => Boolean(s));

      // Linked sizes (one physical piece) move together: the whole group is restored or deducted.
      if (next === "CANCELLED") {
        for (const item of lines) await returnStock(tx, item.variant!, item.quantity);
      } else if (order.status === "CANCELLED") {
        for (const item of lines) {
          if (!(await takeStock(tx, item.variant!, item.quantity))) {
            throw new StockError(`Not enough stock to reopen this order: ${item.titleEn} (${item.size}).`);
          }
        }
      }

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: next,
          // Cash on delivery is collected when the courier delivers.
          ...(next === "DELIVERED" && order.paymentMethod === "COD" ? { paymentStatus: "PAID" as const } : {}),
        },
      });

      const stockMoved = next === "CANCELLED" || order.status === "CANCELLED";
      return stockMoved ? slugs : [];
    });
  } catch (error) {
    if (error instanceof StockError) return { error: error.message };
    console.error("updateOrderStatus failed", error);
    return { error: "Could not update the order. Please try again." };
  }

  if (stockChangedSlugs.length) {
    updateTag(TAGS.products);
    for (const slug of new Set(stockChangedSlugs)) updateTag(TAGS.product(slug));
  }
  refresh();
  return { savedAt: Date.now() };
}

export async function setOrderPaymentStatus(orderId: string, paid: boolean) {
  await assertAdmin();
  await db.order.update({ where: { id: orderId }, data: { paymentStatus: paid ? "PAID" : "UNPAID" } });
  refresh();
}
