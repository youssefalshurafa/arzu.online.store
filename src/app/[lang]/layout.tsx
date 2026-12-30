import type { Metadata, Viewport } from "next";
import "../globals.css";
import { cormorant, geist, plexArabic } from "../fonts";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { ContactBubble } from "@/components/store/contact-bubble";
import { MetaPixel } from "@/components/store/meta-pixel";
import { DictionaryProvider } from "@/components/providers/dictionary-provider";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { getSiteContent } from "@/lib/content/queries";
import { getShippingSettings } from "@/lib/data/settings";
import { dirFor, locales } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [locale, content] = await Promise.all([getLocale(), getSiteContent()]);
  const title = content.seo.title[locale];
  const description = content.seo.description[locale];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: "%s · ARZU" },
    description,
    alternates: { languages: { en: "/", ar: "/ar" } },
    openGraph: { siteName: "ARZU", type: "website", title, description },
  };
}

export const viewport: Viewport = {
  themeColor: "#f7f4ef",
};

export default async function StoreRootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const [dict, shipping] = await Promise.all([getDictionary(locale), getShippingSettings()]);

  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={cn(geist.variable, cormorant.variable, plexArabic.variable, "h-full")}
    >
      <body className="flex min-h-full flex-col">
        <DictionaryProvider locale={locale} dict={dict}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <ContactBubble />
          <CartDrawer shipping={shipping} />
        </DictionaryProvider>
        <MetaPixel />
      </body>
    </html>
  );
}
