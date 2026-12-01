import type { Metadata, Viewport } from "next";
import "../globals.css";
import { cormorant, geist, plexArabic } from "../fonts";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { DictionaryProvider } from "@/components/providers/dictionary-provider";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { dirFor, locales } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: dict.meta.title, template: "%s · ARZU" },
    description: dict.meta.description,
    alternates: { languages: { en: "/", ar: "/ar" } },
    openGraph: { siteName: "ARZU", type: "website", title: dict.meta.title, description: dict.meta.description },
  };
}

export const viewport: Viewport = {
  themeColor: "#f7f4ef",
};

export default async function StoreRootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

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
          <CartDrawer />
        </DictionaryProvider>
      </body>
    </html>
  );
}
