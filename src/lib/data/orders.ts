import "server-only";
import { db } from "@/lib/db";

/** Public order lookup by its unguessable access token (confirmation / tracking page). */
export async function getOrderByToken(token: string) {
  if (!token || token.length > 64) return null;
  return db.order.findUnique({
    where: { accessToken: token },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      customerName: true,
      customerPhone: true,
      governorate: true,
      city: true,
      streetAddress: true,
      notes: true,
      subtotal: true,
      shippingFee: true,
      total: true,
      createdAt: true,
      shippingZone: { select: { estimatedDays: true } },
      items: {
        select: {
          id: true,
          modelCode: true,
          titleEn: true,
          titleAr: true,
          size: true,
          color: true,
          imageUrl: true,
          quantity: true,
          unitPrice: true,
          product: { select: { slug: true } },
        },
      },
    },
  });
}

export type OrderView = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;

export async function getOrdersForUser(userId: string) {
  return db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      orderNumber: true,
      accessToken: true,
      status: true,
      total: true,
      createdAt: true,
      _count: { select: { items: true } },
    },
  });
}
