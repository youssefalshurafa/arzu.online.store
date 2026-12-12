import { z } from "zod";
import { toLatinDigits } from "@/lib/utils";

/** Egyptian mobile: 010 / 011 / 012 / 015 followed by 8 digits. */
export const EGYPT_MOBILE_REGEX = /^01[0125]\d{8}$/;

/**
 * Normalizes user input to the local 11-digit format:
 * "+20 10 1234 5678", "0020101234567 8", "٠١٠١٢٣٤٥٦٧٨" -> "01012345678"
 */
export function normalizeEgyptianPhone(input: string): string {
  let digits = toLatinDigits(input).replace(/[^\d+]/g, "");
  if (digits.startsWith("+20")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("0020")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("20") && digits.length === 12) digits = `0${digits.slice(2)}`;
  else if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`;
  return digits.replace(/\+/g, "");
}

export function isValidEgyptianPhone(input: string): boolean {
  return EGYPT_MOBILE_REGEX.test(normalizeEgyptianPhone(input));
}

/** International format for wa.me / tel links: 01012345678 -> 201012345678 */
export function toInternationalPhone(localPhone: string): string {
  const normalized = normalizeEgyptianPhone(localPhone);
  return normalized.startsWith("0") ? `20${normalized.slice(1)}` : normalized;
}

const trimmed = (max: number) => z.string().trim().max(max);

// ─── Checkout ────────────────────────────────────────────────────────────────

export const cartLineSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
});

export const checkoutSchema = z.object({
  customerName: trimmed(80).min(3, "name"),
  customerPhone: z
    .string()
    .transform(normalizeEgyptianPhone)
    .pipe(z.string().regex(EGYPT_MOBILE_REGEX, "phone")),
  customerEmail: z
    .union([z.literal(""), z.email("email")])
    .optional()
    .transform((value) => (value ? value.toLowerCase() : undefined)),
  shippingZoneId: z.string().min(1, "governorate"),
  city: trimmed(80).min(2, "city"),
  streetAddress: trimmed(300).min(8, "street"),
  notes: trimmed(500).optional().transform((value) => value || undefined),
  paymentMethod: z.enum(["COD", "PAYMOB", "FAWRY"]).default("COD"),
  locale: z.enum(["en", "ar"]).default("en"),
  items: z.array(cartLineSchema).min(1).max(50),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// ─── Auth ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.email().transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(200),
});

export const registerSchema = z.object({
  name: trimmed(80).min(2, "name"),
  email: z.email("email").transform((v) => v.toLowerCase()),
  phone: z
    .string()
    .optional()
    .transform((v) => (v ? normalizeEgyptianPhone(v) : ""))
    .refine((v) => v === "" || EGYPT_MOBILE_REGEX.test(v), "phone"),
  password: z.string().min(8, "password").max(200),
});

// ─── Admin ───────────────────────────────────────────────────────────────────

const optionalInt = z
  .union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const variantInputSchema = z.object({
  id: z.string().optional(),
  size: trimmed(10).min(1, "Size is required").transform((v) => v.toUpperCase()),
  color: trimmed(40).optional().transform((v) => v || null),
  sku: trimmed(40).optional().transform((v) => v || ""),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(100_000),
  /** Sizes with the same value share one stock count (see src/lib/stock.ts). */
  stockGroup: trimmed(40)
    .nullish()
    .transform((v) => v || null),
});

export const productInputSchema = z
  .object({
    modelCode: z.string().trim().regex(/^\d{4,5}$/, "Model code must be 4 or 5 digits"),
    titleEn: trimmed(120).min(2, "English title is required"),
    titleAr: trimmed(120).min(2, "Arabic title is required"),
    slug: trimmed(100)
      .optional()
      .transform((v) => v || ""),
    descriptionEn: trimmed(4000).min(10, "English description is too short"),
    descriptionAr: trimmed(4000).min(10, "Arabic description is too short"),
    price: z.coerce.number().int("Price must be a whole number").min(1, "Price is required").max(1_000_000),
    compareAtPrice: optionalInt,
    categoryId: z.string().min(1, "Choose a category"),
    images: z
      .array(
        z
          .string()
          .trim()
          .refine((v) => v.startsWith("/") || /^https:\/\//.test(v), "Image URLs must start with https:// or /"),
      )
      .min(1, "Add at least one image")
      .max(12),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
    variants: z.array(variantInputSchema).min(1, "Add at least one size"),
  })
  .refine((data) => data.compareAtPrice === null || data.compareAtPrice > data.price, {
    message: "Compare-at price must be higher than the price",
    path: ["compareAtPrice"],
  })
  .refine(
    (data) => {
      const keys = data.variants.map((v) => `${v.size}|${v.color ?? ""}`);
      return new Set(keys).size === keys.length;
    },
    { message: "Each size/colour combination must be unique", path: ["variants"] },
  );

export type ProductInput = z.infer<typeof productInputSchema>;

export const shippingZoneSchema = z.object({
  id: z.string().min(1),
  shippingFee: z.coerce.number().int().min(0).max(10_000),
  estimatedDays: trimmed(20).min(1),
  isActive: z.boolean(),
});

export const categorySchema = z.object({
  id: z.string().optional(),
  nameEn: trimmed(80).min(2, "English name is required"),
  nameAr: trimmed(80).min(2, "Arabic name is required"),
  slug: trimmed(80).optional().transform((v) => v || ""),
  sizeGuide: z.enum(["WOMEN_PLUS", "KIDS"]),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  parentId: z.string().trim().optional().transform((v) => v || null),
});
