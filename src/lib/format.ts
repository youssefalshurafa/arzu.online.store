import type { Locale } from "@/lib/i18n/config";

/**
 * Formats a whole-pound EGP amount.
 * en: "EGP 1,250"   ar: "١٬٢٥٠ ج.م"
 */
export function formatEGP(amount: number, locale: Locale = "en"): string {
  if (locale === "ar") {
    return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(amount)} ج.م`;
  }
  return `EGP ${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatDate(date: Date | string, locale: Locale = "en", withTime = false): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Cairo",
  }).format(value);
}

export function formatNumber(value: number, locale: Locale = "en"): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG").format(value);
}

/** Percentage saved between compare-at price and price, rounded. */
export function discountPercent(price: number, compareAtPrice: number | null | undefined): number {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}
