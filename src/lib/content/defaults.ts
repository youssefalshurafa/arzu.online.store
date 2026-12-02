import en from "@/lib/i18n/dictionaries/en";
import ar from "@/lib/i18n/dictionaries/ar";
import type { SiteContent } from "./schema";

/** Content shown until an admin edits a section (taken from the built-in dictionaries). */
export const defaultSiteContent: SiteContent = {
  announcement: {
    enabled: true,
    text: { en: en.announcement, ar: ar.announcement },
  },
  hero: {
    eyebrow: { en: en.hero.eyebrow, ar: ar.hero.eyebrow },
    title: { en: en.hero.title, ar: ar.hero.title },
    subtitle: { en: en.hero.subtitle, ar: ar.hero.subtitle },
    ctaLabel: { en: en.hero.cta, ar: ar.hero.cta },
    secondaryCtaLabel: { en: en.hero.secondaryCta, ar: ar.hero.secondaryCta },
    image: "/images/products/92848-1.jpg",
  },
  highlights: {
    items: [
      {
        icon: "banknote",
        title: { en: en.home.perks.codTitle, ar: ar.home.perks.codTitle },
        text: { en: en.home.perks.codText, ar: ar.home.perks.codText },
      },
      {
        icon: "truck",
        title: { en: en.home.perks.shippingTitle, ar: ar.home.perks.shippingTitle },
        text: { en: en.home.perks.shippingText, ar: ar.home.perks.shippingText },
      },
      {
        icon: "rotate-ccw",
        title: { en: en.home.perks.exchangeTitle, ar: ar.home.perks.exchangeTitle },
        text: { en: en.home.perks.exchangeText, ar: ar.home.perks.exchangeText },
      },
    ],
  },
  footer: {
    tagline: { en: en.footer.tagline, ar: ar.footer.tagline },
    whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
    phone: "",
    email: "",
    instagram: "",
    facebook: "",
    tiktok: "",
  },
  seo: {
    title: { en: en.meta.title, ar: ar.meta.title },
    description: { en: en.meta.description, ar: ar.meta.description },
  },
};
