import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { ADMIN_PAGE_SIZE, LOW_STOCK_THRESHOLD, sortSizeLabels, sortSizes } from "@/lib/constants";
import { stockEntries } from "@/lib/stock";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";

// Admin data is always read fresh (no "use cache"); pages render it inside <Suspense>.

export async function getDashboardStats() {
  // Uses the current date, so it must run per request.
  await connection();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [revenue, monthRevenue, delivered, statusCounts, lowStock, recentOrders, productCount] = await Promise.all([
    db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true }, _count: true }),
    db.order.aggregate({ where: { status: { not: "CANCELLED" }, createdAt: { gte: startOfMonth } }, _sum: { total: true } }),
    db.order.aggregate({ where: { status: "DELIVERED" }, _sum: { total: true } }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    // All low sizes (a small list), so linked sizes can be combined before taking the top 12.
    db.productVariant.findMany({
      where: { stock: { lte: LOW_STOCK_THRESHOLD } },
      orderBy: [{ stock: "asc" }, { productId: "asc" }],
      select: {
        id: true,
        productId: true,
        stockGroup: true,
        size: true,
        color: true,
        stock: true,
        sku: true,
        product: { select: { id: true, modelCode: true, titleEn: true, isActive: true } },
      },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, customerName: true, governorate: true, total: true, status: true, createdAt: true },
    }),
    db.product.count({ where: { isActive: true } }),
  ]);

  const counts = Object.fromEntries(statusCounts.map((row) => [row.status, row._count._all])) as Partial<
    Record<OrderStatus, number>
  >;
  // Linked sizes share one count: list and count each group once ("S/M").
  const lowStockEntries = stockEntries(lowStock).map((entry) => ({
    ...entry.variants[0],
    size: sortSizeLabels(entry.sizes).join("/"),
    linked: entry.linked,
  }));

  return {
    totalRevenue: revenue._sum.total ?? 0,
    orderCount: revenue._count,
    monthRevenue: monthRevenue._sum.total ?? 0,
    deliveredRevenue: delivered._sum.total ?? 0,
    statusCounts: counts,
    lowStock: lowStockEntries.slice(0, 12),
    lowStockCount: lowStockEntries.length,
    recentOrders,
    productCount,
  };
}

export type AdminProductFilter = { q?: string; status?: "active" | "inactive" | "low"; page?: number; pageSize?: number };

export async function getAdminProducts(filter: AdminProductFilter) {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = filter.pageSize ?? ADMIN_PAGE_SIZE;
  const where: Prisma.ProductWhereInput = {};
  if (filter.q) {
    where.OR = [
      { modelCode: { startsWith: filter.q.replace(/^#/, "") } },
      { titleEn: { contains: filter.q, mode: "insensitive" } },
      { titleAr: { contains: filter.q, mode: "insensitive" } },
    ];
  }
  if (filter.status === "active") where.isActive = true;
  if (filter.status === "inactive") where.isActive = false;
  if (filter.status === "low") where.variants = { some: { stock: { lte: LOW_STOCK_THRESHOLD } } };

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        modelCode: true,
        titleEn: true,
        slug: true,
        price: true,
        compareAtPrice: true,
        images: true,
        isActive: true,
        isFeatured: true,
        category: { select: { nameEn: true, parent: { select: { nameEn: true } } } },
        variants: { select: { id: true, productId: true, stockGroup: true, size: true, color: true, stock: true } },
      },
    }),
  ]);

  return {
    products: products.map((p) => ({ ...p, variants: sortSizes(p.variants) })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Customers waiting for one sold-out size ("Notify me when available"), for Admin → Restock requests. */
export type RestockGroup = {
  key: string;
  product: { id: string; modelCode: string; titleEn: string; titleAr: string; slug: string; image: string | null; isActive: boolean };
  size: string;
  color: string | null;
  /** Current stock of the size; null when the size was deleted. */
  stock: number | null;
  requests: {
    id: string;
    phone: string;
    locale: string;
    createdAt: Date;
    notifiedAt: Date | null;
    user: { name: string; email: string } | null;
  }[];
};

/**
 * Waiting requests grouped by size, sizes that are back in stock first; or the last 200
 * notified ones. Each group lists its customers oldest first.
 */
export async function getRestockRequests(view: "waiting" | "notified"): Promise<RestockGroup[]> {
  const waiting = view === "waiting";
  const rows = await db.restockRequest.findMany({
    where: { notifiedAt: waiting ? null : { not: null } },
    orderBy: waiting ? { createdAt: "asc" } : { notifiedAt: "desc" },
    take: waiting ? 1000 : 200,
    select: {
      id: true,
      size: true,
      color: true,
      phone: true,
      locale: true,
      createdAt: true,
      notifiedAt: true,
      variantId: true,
      variant: { select: { stock: true } },
      product: { select: { id: true, modelCode: true, titleEn: true, titleAr: true, slug: true, images: true, isActive: true } },
      user: { select: { name: true, email: true } },
    },
  });

  const groups = new Map<string, RestockGroup>();
  for (const { product, variant, variantId, size, color, ...request } of rows) {
    const key = `${product.id}:${variantId ?? `${size}:${color ?? ""}`}`;
    let group = groups.get(key);
    if (!group) {
      const { images, ...info } = product;
      group = { key, product: { ...info, image: images[0] ?? null }, size, color, stock: variant?.stock ?? null, requests: [] };
      groups.set(key, group);
    }
    group.requests.push(request);
  }
  const list = [...groups.values()];
  if (waiting) {
    const ready = (g: RestockGroup) => (g.stock !== null && g.stock > 0 && g.product.isActive ? 1 : 0);
    list.sort((a, b) => ready(b) - ready(a) || b.requests.length - a.requests.length || +a.requests[0].createdAt - +b.requests[0].createdAt);
  }
  return list;
}

/** A recent order, as the admin's new-order alerts show it. */
export type PulseOrder = { id: string; orderNumber: string; customerName: string; governorate: string; total: number; pieces: number; createdAt: string };

/** What the admin pages check every few seconds: orders waiting for confirmation, restock requests ready to send, and the latest orders. */
export async function getOrderPulse(): Promise<{ pending: number; restockReady: number; latest: PulseOrder[] }> {
  const [pending, restockReady, latest] = await Promise.all([
    db.order.count({ where: { status: "PENDING" } }),
    // Customers who can be told their size is back (waiting, size in stock, product visible).
    db.restockRequest.count({ where: { notifiedAt: null, variant: { stock: { gt: 0 } }, product: { isActive: true } } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        governorate: true,
        total: true,
        createdAt: true,
        items: { select: { quantity: true } },
      },
    }),
  ]);
  return {
    pending,
    restockReady,
    latest: latest.map(({ items, createdAt, ...order }) => ({
      ...order,
      pieces: items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: createdAt.toISOString(),
    })),
  };
}

/** One stock count of a product for the Quick stock screen: a size, or linked sizes (e.g. "S/M"). */
export type QuickStockEntry = { key: string; variantId: string; label: string; linked: boolean; stock: number };
export type QuickStockProduct = {
  id: string;
  modelCode: string;
  titleEn: string;
  titleAr: string;
  image: string | null;
  isActive: boolean;
  entries: QuickStockEntry[];
};

function quickStockEntries(variants: { id: string; productId: string; stockGroup: string | null; size: string; color: string | null; stock: number }[]): QuickStockEntry[] {
  return stockEntries(sortSizes(variants)).map((entry) => {
    const colors = [...new Set(entry.variants.map((v) => v.color).filter(Boolean))];
    return {
      key: entry.key,
      // Any size of a linked group stands for the whole group in stock writes.
      variantId: entry.variants[0].id,
      label: [entry.sizes.join("/"), ...colors].join(" · "),
      linked: entry.linked,
      stock: entry.stock,
    };
  });
}

/** Every product (hidden ones too) with its stock counts, for searching on the Quick stock screen. */
export async function getQuickStockProducts(): Promise<QuickStockProduct[]> {
  const products = await db.product.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      modelCode: true,
      titleEn: true,
      titleAr: true,
      images: true,
      isActive: true,
      variants: { select: { id: true, productId: true, stockGroup: true, size: true, color: true, stock: true } },
    },
  });
  return products.map(({ images, variants, ...product }) => ({
    ...product,
    image: images[0] ?? null,
    entries: quickStockEntries(variants),
  }));
}

export async function getAdminProduct(id: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: { variants: true, _count: { select: { orderItems: true } } },
  });
  if (!product) return null;
  return { ...product, variants: sortSizes(product.variants) };
}

/** All categories, each section followed by its subcategories. `label` reads e.g. "Kids › Boys". */
export async function getAllCategories() {
  const rows = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { products: true, children: true } } },
  });
  const ids = new Set(rows.map((r) => r.id));
  return rows
    .filter((r) => !r.parentId || !ids.has(r.parentId))
    .flatMap((section) => [
      { ...section, label: section.nameEn },
      ...rows.filter((r) => r.parentId === section.id).map((child) => ({ ...child, label: `${section.nameEn} › ${child.nameEn}` })),
    ]);
}

export type AdminOrderFilter = { status?: OrderStatus; q?: string; page?: number };

export async function getAdminOrders(filter: AdminOrderFilter) {
  const page = Math.max(1, filter.page ?? 1);
  const where: Prisma.OrderWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.q) {
    const q = filter.q.trim();
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      ...(digits.length >= 4 ? [{ customerPhone: { contains: digits } }, { orderNumber: { endsWith: digits } }] : []),
    ];
  }

  const [total, orders, statusCounts] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerPhone: true,
        governorate: true,
        city: true,
        total: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        createdAt: true,
        _count: { select: { items: true } },
        // For the row's WhatsApp message (see buildCustomerMessage).
        accessToken: true,
        locale: true,
        streetAddress: true,
        shippingFee: true,
        items: { select: { modelCode: true, titleEn: true, titleAr: true, size: true, color: true, quantity: true, unitPrice: true } },
        shippingZone: { select: { governorateEn: true, governorateAr: true, estimatedDays: true } },
      },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return {
    orders,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    statusCounts: Object.fromEntries(statusCounts.map((r) => [r.status, r._count._all])) as Partial<Record<OrderStatus, number>>,
  };
}

export async function getAdminOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    include: {
      items: { include: { variant: { select: { stock: true } } } },
      user: { select: { name: true, email: true } },
      shippingZone: { select: { governorateEn: true, governorateAr: true, estimatedDays: true } },
    },
  });
}

export async function getAllShippingZones() {
  return db.shippingZone.findMany({
    orderBy: [{ sortOrder: "asc" }, { governorateEn: "asc" }],
    include: { _count: { select: { orders: true } } },
  });
}

export async function getAllPages() {
  return db.page.findMany({
    orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
    select: { id: true, slug: true, titleEn: true, titleAr: true, isPublished: true, showInFooter: true, sortOrder: true, updatedAt: true },
  });
}

export async function getPageById(id: string) {
  return db.page.findUnique({ where: { id } });
}

export async function getAdmins() {
  return db.user.findMany({
    where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
}

export async function getPendingInvites() {
  // connection(): "now" must be evaluated per request.
  await connection();
  return db.adminInvite.findMany({
    where: { acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, email: true, expiresAt: true, createdAt: true, invitedBy: { select: { name: true, email: true } } },
  });
}
