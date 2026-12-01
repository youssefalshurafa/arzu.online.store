import type { OrderStatus, SizeGuide } from "@/generated/prisma/enums";

/** Display order for size pills and filters. Unknown sizes sort to the end. */
export const SIZE_ORDER = [
  "2Y", "4Y", "6Y", "8Y", "10Y", "12Y", "14Y",
  "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL",
] as const;

export const WOMEN_SIZES = ["XL", "2XL", "3XL", "4XL"] as const;
export const KIDS_SIZES = ["2Y", "4Y", "6Y", "8Y", "10Y", "12Y"] as const;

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

/** Garment measurements in centimetres, used by the size-guide modal. */
export type SizeChartRow = { size: string; bust: string; waist: string; hips: string; length: string };

export const SIZE_CHARTS: Record<SizeGuide, SizeChartRow[]> = {
  WOMEN_PLUS: [
    { size: "XL", bust: "112–118", waist: "96–102", hips: "120–126", length: "72" },
    { size: "2XL", bust: "118–126", waist: "102–110", hips: "126–134", length: "74" },
    { size: "3XL", bust: "126–134", waist: "110–118", hips: "134–142", length: "76" },
    { size: "4XL", bust: "134–142", waist: "118–126", hips: "142–150", length: "78" },
  ],
  KIDS: [
    { size: "2Y", bust: "52–54", waist: "50–52", hips: "54–56", length: "38" },
    { size: "4Y", bust: "55–57", waist: "52–54", hips: "58–60", length: "42" },
    { size: "6Y", bust: "59–62", waist: "54–56", hips: "62–65", length: "47" },
    { size: "8Y", bust: "63–66", waist: "56–58", hips: "66–70", length: "52" },
    { size: "10Y", bust: "67–71", waist: "58–61", hips: "71–75", length: "57" },
    { size: "12Y", bust: "72–76", waist: "61–64", hips: "76–80", length: "62" },
  ],
};

export const PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;
