import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Banknote, RotateCcw } from "lucide-react";
import { getProductBySlug, getRelatedProducts } from "@/lib/data/catalog";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductPurchase } from "@/components/store/product-purchase";
import { ProductGrid } from "@/components/store/product-grid";
import { Price } from "@/components/store/price";
import { MetaViewContent } from "@/components/store/meta-pixel";
import { discountPercent } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [product, locale] = await Promise.all([getProductBySlug(decodeURIComponent(slug)), getLocale()]);
  if (!product) return {};
  const title = locale === "ar" ? product.titleAr : product.titleEn;
  const description = (locale === "ar" ? product.descriptionAr : product.descriptionEn).slice(0, 160);
  return {
    title: `${title} #${product.modelCode}`,
    description,
    openGraph: { title, description, images: product.images[0] ? [product.images[0]] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/product/[slug]">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page py-8 md:py-12">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid animate-pulse gap-10 md:grid-cols-2" aria-hidden>
      <div className="aspect-3/4 rounded-2xl bg-sand" />
      <div className="space-y-4">
        <div className="h-4 w-24 rounded bg-sand" />
        <div className="h-10 w-3/4 rounded bg-sand" />
        <div className="h-6 w-32 rounded bg-sand" />
        <div className="flex gap-2 pt-6">
          <div className="h-12 w-16 rounded-xl bg-sand" />
          <div className="h-12 w-16 rounded-xl bg-sand" />
          <div className="h-12 w-16 rounded-xl bg-sand" />
        </div>
        <div className="h-12 w-full rounded-full bg-sand" />
      </div>
    </div>
  );
}

async function ProductContent({
  params,
  locale,
  dict,
}: {
  params: Promise<{ slug: string }>;
  locale: Locale;
  dict: Dictionary;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(decodeURIComponent(slug));
  if (!product) notFound();

  const related = await getRelatedProducts(product.categoryId, product.id, 4);
  const title = locale === "ar" ? product.titleAr : product.titleEn;
  const description = locale === "ar" ? product.descriptionAr : product.descriptionEn;
  const categoryName = locale === "ar" ? product.category.nameAr : product.category.nameEn;
  const discount = discountPercent(product.price, product.compareAtPrice);
  const inStock = product.variants.some((v) => v.stock > 0);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    sku: product.modelCode,
    image: product.images.map((src) => (src.startsWith("/") ? `${siteUrl}${src}` : src)),
    description,
    brand: { "@type": "Brand", name: "ARZU" },
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: product.price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href={localePath(locale, "/")} className="hover:text-ink">
          {dict.nav.home}
        </Link>
        <span aria-hidden>/</span>
        {product.category.parent && (
          <>
            <Link href={localePath(locale, `/shop?category=${product.category.parent.slug}`)} className="hover:text-ink">
              {locale === "ar" ? product.category.parent.nameAr : product.category.parent.nameEn}
            </Link>
            <span aria-hidden>/</span>
          </>
        )}
        <Link href={localePath(locale, `/shop?category=${product.category.slug}`)} className="hover:text-ink">
          {categoryName}
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink-soft">{title}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <ProductGallery key={product.id} images={product.images} title={title} />

        <div className="md:pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="ltr-nums rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold tracking-wider">
              {dict.product.modelCode} #{product.modelCode}
            </span>
            {discount > 0 && (
              <span className="rounded-full bg-rose px-3 py-1 text-xs font-medium text-white">
                {dict.product.sale} −{discount}%
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-4xl leading-tight font-medium md:text-5xl">{title}</h1>
          <Price price={product.price} compareAtPrice={product.compareAtPrice} locale={locale} size="lg" className="mt-4" />

          <MetaViewContent modelCode={product.modelCode} price={product.price} />
          <div className="mt-8">
            <ProductPurchase
              key={product.id}
              product={{
                id: product.id,
                slug: product.slug,
                modelCode: product.modelCode,
                titleEn: product.titleEn,
                titleAr: product.titleAr,
                price: product.price,
                images: product.images,
                variants: product.variants,
                sizeGuide: product.sizeGuide,
              }}
            />
          </div>

          <ul className="mt-8 space-y-3 rounded-2xl bg-sand/70 p-5 text-sm text-ink-soft">
            <li className="flex items-center gap-3">
              <Banknote className="h-5 w-5 text-rose-dark" strokeWidth={1.6} /> {dict.product.deliveryNote}
            </li>
            <li className="flex items-center gap-3">
              <RotateCcw className="h-5 w-5 text-rose-dark" strokeWidth={1.6} /> {dict.product.exchangeNote}
            </li>
          </ul>

          <section className="mt-8 border-t border-line pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest">{dict.product.description}</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{description}</p>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted">{dict.product.modelCode}</dt>
              <dd className="ltr-nums">#{product.modelCode}</dd>
              <dt className="text-muted">{dict.product.category}</dt>
              <dd>{categoryName}</dd>
              <dt className="text-muted">{dict.product.sizes}</dt>
              <dd className="ltr-nums">{[...new Set(product.variants.map((v) => v.size))].join(" · ")}</dd>
            </dl>
          </section>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl font-medium">{dict.product.youMayLike}</h2>
          <ProductGrid products={related} locale={locale} dict={dict} />
        </section>
      )}
    </>
  );
}
