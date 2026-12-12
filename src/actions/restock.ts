"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { EGYPT_MOBILE_REGEX, normalizeEgyptianPhone } from "@/lib/validation";

export type RestockResult =
  | { status: "saved"; phone: string }
  | { status: "needPhone" }
  | { status: "invalidPhone" }
  | { status: "inStock" }
  | { status: "error" };

/** Most open requests one number can have, so nobody can flood the admin's list. */
const MAX_OPEN_PER_PHONE = 30;

/**
 * "Notify me when available" for a sold-out size. Signed-in customers with a known number
 * (on their account, or from their last order) need nothing else; everyone else is asked
 * for a WhatsApp number (`needPhone`). Asking twice for the same size changes nothing.
 */
export async function requestRestock(input: { variantId: string; phone?: string; locale?: string }): Promise<RestockResult> {
  const variantId = typeof input?.variantId === "string" ? input.variantId.slice(0, 64) : "";
  const locale: Locale = isLocale(String(input?.locale)) ? (input.locale as Locale) : "en";
  if (!variantId) return { status: "error" };

  try {
    const variant = await db.productVariant.findUnique({
      where: { id: variantId },
      select: { id: true, productId: true, size: true, color: true, stock: true, product: { select: { isActive: true } } },
    });
    if (!variant || !variant.product.isActive) return { status: "error" };
    // The page may be a little behind: the size is back already.
    if (variant.stock > 0) return { status: "inStock" };

    const session = await auth();
    const user = session?.user?.id
      ? await db.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, phone: true, orders: { orderBy: { createdAt: "desc" }, take: 1, select: { customerPhone: true } } },
        })
      : null;

    let phone: string | null = null;
    if (typeof input.phone === "string" && input.phone.trim() !== "") {
      const typed = normalizeEgyptianPhone(input.phone.slice(0, 40));
      if (!EGYPT_MOBILE_REGEX.test(typed)) return { status: "invalidPhone" };
      phone = typed;
    } else if (user) {
      const known = normalizeEgyptianPhone(user.phone || user.orders[0]?.customerPhone || "");
      if (EGYPT_MOBILE_REGEX.test(known)) phone = known;
    }
    if (!phone) return { status: "needPhone" };

    const existing = await db.restockRequest.findFirst({ where: { variantId, phone, notifiedAt: null }, select: { id: true } });
    if (!existing) {
      const open = await db.restockRequest.count({ where: { phone, notifiedAt: null } });
      if (open < MAX_OPEN_PER_PHONE) {
        await db.restockRequest.create({
          data: { productId: variant.productId, variantId, size: variant.size, color: variant.color, userId: user?.id ?? null, phone, locale },
        });
      }
    }
    return { status: "saved", phone };
  } catch (error) {
    console.error("requestRestock failed", error);
    return { status: "error" };
  }
}
