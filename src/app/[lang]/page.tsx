import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, RotateCcw, Truck } from "lucide-react";
import { getCategories, getFeaturedProducts, getNewArrivals } from "@/lib/data/catalog";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { plural } from "@/lib/i18n/interpolate";
import { ProductGrid } from "@/components/store/product-grid";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, categories, featured, newArrivals] = await Promise.all([
    getDictionary(locale),
    getCategories(),
    getFeaturedProducts(4),
    getNewArrivals(8),
  ]);
  const shopHref = localePath(locale, "/shop");
  const arrowClass = "h-4 w-4 rtl:rotate-180";

  const perks = [
    { icon: Banknote, title: dict.home.perks.codTitle, text: dict.home.perks.codText },
    { icon: Truck, title: dict.home.perks.shippingTitle, text: dict.home.perks.shippingText },
    { icon: RotateCcw, title: dict.home.perks.exchangeTitle, text: dict.home.perks.exchangeText },
  ];

  return (
    <>
      {/* Hero */}
      <section className="bg-sand/70">
        <div className="container-page grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
          <div className="max-w-xl space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-dark">{dict.hero.eyebrow}</p>
            <h1 className="font-display text-5xl leading-[1.05] font-medium tracking-tight text-ink md:text-6xl lg:text-7xl">
              {dict.hero.title}
            </h1>
            <p className="max-w-md text-base leading-relaxed text-ink-soft md:text-lg">{dict.hero.subtitle}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={shopHref} className={buttonClasses("primary", "lg")}>
                {dict.hero.cta}
                <ArrowRight className={arrowClass} />
              </Link>
              <Link href={`${shopHref}?sort=newest`} className={buttonClasses("outline", "lg")}>
                {dict.hero.secondaryCta}
              </Link>
            </div>
          </div>
          <div className="relative aspect-4/3 overflow-hidden rounded-3xl bg-sand shadow-sm">
            <Image
              src="/images/hero.svg"
              alt=""
              fill
              preload
              unoptimized
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Perks */}
      <section className="border-y border-line bg-surface">
        <ul className="container-page grid gap-6 py-6 sm:grid-cols-3">
          {perks.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="container-page mt-16">
          <h2 className="font-display text-3xl font-medium md:text-4xl">{dict.home.shopByCategory}</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {categories.map((category) => {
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
