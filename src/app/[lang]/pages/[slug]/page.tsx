import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/content/queries";
import { getLocale } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n/config";
import { RichText } from "@/components/store/rich-text";

export async function generateMetadata({ params }: PageProps<"/[lang]/pages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [page, locale] = await Promise.all([getPublishedPage(decodeURIComponent(slug)), getLocale()]);
  if (!page) return {};
  return { title: locale === "ar" ? page.titleAr : page.titleEn };
}

export default async function InfoPage({ params }: PageProps<"/[lang]/pages/[slug]">) {
  const locale = await getLocale();
  return (
    <div className="container-page max-w-3xl py-12 md:py-16">
      <Suspense
        fallback={
          <div className="animate-pulse space-y-4" aria-hidden>
            <div className="h-10 w-2/3 rounded bg-sand" />
            <div className="h-4 w-full rounded bg-sand" />
            <div className="h-4 w-5/6 rounded bg-sand" />
            <div className="h-4 w-4/6 rounded bg-sand" />
          </div>
        }
      >
        <InfoPageContent params={params} locale={locale} />
      </Suspense>
    </div>
  );
}

async function InfoPageContent({ params, locale }: { params: Promise<{ slug: string }>; locale: Locale }) {
  const { slug } = await params;
  const page = await getPublishedPage(decodeURIComponent(slug));
  if (!page) notFound();

  return (
    <article>
      <h1 className="font-display text-4xl font-medium md:text-5xl">{locale === "ar" ? page.titleAr : page.titleEn}</h1>
      <div className="mt-8">
        <RichText source={locale === "ar" ? page.bodyAr : page.bodyEn} />
      </div>
    </article>
  );
}
