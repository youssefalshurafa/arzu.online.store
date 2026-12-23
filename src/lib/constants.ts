import type { OrderStatus, SizeGuide } from "@/generated/prisma/enums";

/** Display order for size pills and filters. Unknown sizes sort to the end. */
export const SIZE_ORDER = [
  "2Y", "4Y", "6Y", "8Y", "10Y", "12Y", "14Y",
  "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL",
] as const;

/** Size presets for the admin product editor. */
export const REGULAR_SIZES = ["S", "M", "L"] as const;
export const PLUS_SIZES = ["XL", "2XL", "3XL"] as const;

export function sortSizes<T extends { size: string }>(items: T[]): T[] {
  const rank = (size: string) => {
    const index = (SIZE_ORDER as readonly string[]).indexOf(size.toUpperCase());
    return index === -1 ? SIZE_ORDER.length : index;
  };
  return [...items].sort((a, b) => rank(a.size) - rank(b.size) || a.size.localeCompare(b.size));
}

export function sortSizeLabels(sizes: string[]): string[] {
  return sortSizes(sizes.map((size) => ({ size }))).map((s) => s.size);
}

export const LOW_STOCK_THRESHOLD = Number(process.env.LOW_STOCK_THRESHOLD ?? 5);

export const MAX_QTY_PER_LINE = 20;

export const ORDER_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

/** Tailwind classes per order status, shared by admin and storefront badges. */
export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  CONFIRMED: "bg-sky-50 text-sky-800 ring-sky-200",
  SHIPPED: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  CANCELLED: "bg-stone-100 text-stone-600 ring-stone-300",
};

/** Garment measurements in centimetres (from the ARZU size chart), used by the size-guide modal. */
export type SizeChartRow = { size: string; chest: number; topLength: number; pantsLength: number };

export const SIZE_CHARTS: Record<SizeGuide, SizeChartRow[]> = {
  WOMEN_PLUS: [
    { size: "S", chest: 53, topLength: 62, pantsLength: 94 },
    { size: "M", chest: 53, topLength: 62, pantsLength: 94 },
    { size: "L", chest: 55, topLength: 64, pantsLength: 96 },
    { size: "XL", chest: 60, topLength: 70, pantsLength: 101 },
    { size: "2XL", chest: 60, topLength: 70, pantsLength: 101 },
    { size: "3XL", chest: 64, topLength: 70, pantsLength: 101 },
  ],
  // No children's size chart yet; the size-guide link is hidden while this is empty.
  KIDS: [],
};

export const PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;
/** Admin products grid: more tiles per page, since each one is only a photo and a code. */
export const ADMIN_GRID_PAGE_SIZE = 60;
/** Remembers the admin's list/grid choice on the products page. */
export const ADMIN_PRODUCTS_VIEW_COOKIE = "arzu-admin-products-view";
/** Remembers the admin's list/grid choice on the Quick stock page. */
export const ADMIN_STOCK_VIEW_COOKIE = "arzu-admin-stock-view";
