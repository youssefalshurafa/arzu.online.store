import Link from "next/link";
import { ArrowRight, Banknote, Gift, Heart, RotateCcw, ShieldCheck, Shirt, Sparkles, Truck, type LucideIcon } from "lucide-react";
import { categoryTree, getCategories, getFeaturedProducts, getNewArrivals } from "@/lib/data/catalog";
import { getSiteContent } from "@/lib/content/queries";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { plural } from "@/lib/i18n/interpolate";
import { ProductGrid } from "@/components/store/product-grid";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HighlightIcon } from "@/lib/content/schema";

const HIGHLIGHT_ICONS: Record<HighlightIcon, LucideIcon> = {
  banknote: Banknote,
  truck: Truck,
  "rotate-ccw": RotateCcw,
  "shield-check": ShieldCheck,
  sparkles: Sparkles,
  heart: Heart,
  shirt: Shirt,
  gift: Gift,
};

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, content, categories, featured, newArrivals] = await Promise.all([
    getDictionary(locale),
    getSiteContent(),
    getCategories(),
    getFeaturedProducts(4),
    getNewArrivals(8),
  ]);
  const shopHref = localePath(locale, "/shop");
  const arrowClass = "h-4 w-4 rtl:rotate-180";
  const { hero, highlights } = content;
  // One tile per section (Kids covers Boys and Girls).
  const shopCategories = categoryTree(categories).filter((c) => c.productCount > 0);
  const columns = ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-2 lg:grid-cols-4"][highlights.items.length];

  return (
    <>
      {/* Hero */}
      <section className="bg-sand/70">
        <div className="container-page grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
          <div className="max-w-xl space-y-6">
            {hero.eyebrow[locale] && (
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-dark">{hero.eyebrow[locale]}</p>
            )}
            <h1 className="font-display text-5xl leading-[1.05] font-medium tracking-tight text-ink md:text-6xl lg:text-7xl">
              {hero.title[locale]}
            </h1>
            {hero.subtitle[locale] && (
              <p className="max-w-md text-base leading-relaxed whitespace-pre-line text-ink-soft md:text-lg">{hero.subtitle[locale]}</p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={shopHref} className={buttonClasses("primary", "lg")}>
                {hero.ctaLabel[locale]}
                <ArrowRight className={arrowClass} />
              </Link>
              {hero.secondaryCtaLabel[locale] && (
                <Link href={`${shopHref}?sort=newest`} className={buttonClasses("outline", "lg")}>
                  {hero.secondaryCtaLabel[locale]}
                </Link>
              )}
            </div>
          </div>
          <div className="relative aspect-4/5 w-full overflow-hidden rounded-3xl bg-sand shadow-sm md:max-w-md md:justify-self-end lg:max-w-lg">
            <ProductImage src={hero.image} alt="" fill preload sizes="(min-width: 1024px) 32rem, (min-width: 768px) 28rem, 100vw" className="object-cover object-top" />
          </div>
        </div>
      </section>

      {/* Highlights */}
      {highlights.items.length > 0 && (
        <section className="border-y border-line bg-surface">
          <ul className={cn("container-page grid gap-6 py-6", columns)}>
            {highlights.items.map((item, index) => {
              const Icon = HIGHLIGHT_ICONS[item.icon];
              return (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
                    <Icon className="h-5 w-5" strokeWidth={1.6} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{item.title[locale]}</p>
                    {item.text[locale] && <p className="text-sm text-muted">{item.text[locale]}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Categories */}
      {shopCategories.length > 0 && (
        <section className="container-page mt-16">
          <h2 className="font-display text-3xl font-medium md:text-4xl">{dict.home.shopByCategory}</h2>
          <div className={cn("mt-6 grid grid-cols-2 gap-4", shopCategories.length === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4")}>
            {shopCategories.map((category) => {
              const name = locale === "ar" ? category.nameAr : category.nameEn;
              return (
                <Link
                  key={category.id}
                  href={localePath(locale, `/shop?category=${category.slug}`)}
                  className="group relative overflow-hidden rounded-2xl bg-sand"
                >
                  <div className="relative aspect-3/4">
                    <ProductImage
                      src={category.coverImage}
                      alt={name}
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink/70 via-ink/25 to-transparent p-4 pt-16">
                    <p className="text-base font-medium text-white md:text-lg">{name}</p>
                    <p className="text-xs text-white/80">{plural(category.productCount, dict.shop.resultsOne, dict.shop.results)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <section className="container-page mt-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium md:text-4xl">{dict.home.featured}</h2>
            <Link href={shopHref} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
              {dict.home.viewAll} <ArrowRight className={arrowClass} />
            </Link>
          </div>
          <ProductGrid products={featured} locale={locale} dict={dict} preloadFirst={4} />
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <section className="container-page mt-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium md:text-4xl">{dict.home.newArrivals}</h2>
            <Link href={`${shopHref}?sort=newest`} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
              {dict.home.viewAll} <ArrowRight className={arrowClass} />
            </Link>
          </div>
          <ProductGrid products={newArrivals} locale={locale} dict={dict} />
        </section>
      )}
    </>
  );
}
