// Client-safe locale helpers (no server-only imports here).

export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/**
 * The visitor's own language choice (set by the language switcher). Without it, the store
 * follows the phone's / browser's language; with it, the choice wins.
 */
export const LOCALE_COOKIE = "arzu-lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "ar";
}

/** The `locale` hidden field that storefront forms send, defaulting to English. */
export function localeFromForm(formData: FormData): Locale {
  const value = formData.get("locale");
  return typeof value === "string" && isLocale(value) ? value : defaultLocale;
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/**
 * Builds a storefront URL for a locale. English (default) has no prefix
 * (/shop), Arabic is prefixed (/ar/shop). The proxy maps unprefixed paths to /en.
 */
export function localePath(locale: Locale, path: string = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Removes a locale prefix from a pathname: /ar/shop -> /shop, /en -> / */
export function stripLocale(pathname: string): string {
  const match = pathname.match(/^\/(en|ar)(?=\/|$)/);
  if (!match) return pathname || "/";
  const rest = pathname.slice(match[0].length);
  return rest === "" ? "/" : rest;
}

/** Picks the localized field from a record with En/Ar variants. */
export function pick<T extends Record<string, unknown>>(
  record: T,
  field: string,
  locale: Locale,
): string {
  const key = `${field}${locale === "ar" ? "Ar" : "En"}`;
  const fallbackKey = `${field}En`;
  const value = record[key] ?? record[fallbackKey];
  return typeof value === "string" ? value : "";
}
