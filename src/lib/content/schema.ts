import { z } from "zod";

/** A text in both store languages. */
export const localized = (max: number, min = 0) =>
  z.object({
    en: z.string().trim().min(min).max(max),
    ar: z.string().trim().min(min).max(max),
  });

export type Localized = { en: string; ar: string };

const imageUrl = z
  .string()
  .trim()
  .refine((v) => v.startsWith("/") || /^https:\/\//.test(v), "Use https://… or a path starting with /");

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https:\/\//.test(v), "Links must start with https://");

/** Icons the admin can choose for the home-page highlights. */
export const HIGHLIGHT_ICONS = ["banknote", "truck", "rotate-ccw", "shield-check", "sparkles", "heart", "shirt", "gift"] as const;
export type HighlightIcon = (typeof HIGHLIGHT_ICONS)[number];

export const contentSchemas = {
  announcement: z.object({
    enabled: z.boolean(),
    text: localized(160),
  }),
  hero: z.object({
    eyebrow: localized(60),
    title: localized(120, 2),
    subtitle: localized(300),
    ctaLabel: localized(40, 1),
    secondaryCtaLabel: localized(40),
    image: imageUrl,
  }),
  highlights: z.object({
    items: z
      .array(
        z.object({
          icon: z.enum(HIGHLIGHT_ICONS),
          title: localized(60, 1),
          text: localized(160),
        }),
      )
      .max(4),
  }),
  footer: z.object({
    tagline: localized(300),
    whatsapp: z
      .string()
      .trim()
      .transform((v) => v.replace(/[^\d]/g, ""))
      .refine((v) => v === "" || (v.length >= 10 && v.length <= 15), "WhatsApp number: international format, e.g. 201001234567"),
    phone: z.string().trim().max(30),
    email: z.union([z.literal(""), z.email("Enter a valid email")]),
    instagram: optionalUrl,
    facebook: optionalUrl,
    tiktok: optionalUrl,
  }),
  seo: z.object({
    title: localized(70, 2),
    description: localized(170),
  }),
};

export type ContentKey = keyof typeof contentSchemas;
export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[];

export type SiteContent = { [K in ContentKey]: z.infer<(typeof contentSchemas)[K]> };

export const pageSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v.toLowerCase()),
  titleEn: z.string().trim().min(2, "English title is required").max(120),
  titleAr: z.string().trim().min(2, "Arabic title is required").max(120),
  bodyEn: z.string().trim().min(10, "English text is too short").max(20000),
  bodyAr: z.string().trim().min(10, "Arabic text is too short").max(20000),
  isPublished: z.boolean(),
  showInFooter: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(999),
});
