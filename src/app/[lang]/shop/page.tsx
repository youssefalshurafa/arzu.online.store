import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAvailableSizes, getCategories, searchProducts, type ShopQuery, type ShopSort } from "@/lib/data/catalog";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { plural, t } from "@/lib/i18n/interpolate";
import { ProductGrid, ProductGridSkeleton } from "@/components/store/product-grid";
import { ShopFilters, SortSelect } from "@/components/store/shop-filters";
import { buttonClasses } from "@/components/ui/button";
import { toLatinDigits } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.shop.title };
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function toPrice(value: string | undefined) {
  if (!value) return undefined;
  const n = Number(toLatinDigits(value));
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

function parseQuery(params: RawSearchParams): ShopQuery & { sort: ShopSort; sizes: string[] } {
  const sortParam = first(params.sort);
  const sort: ShopSort = sortParam === "price-asc" || sortParam === "price-desc" ? sortParam : "newest";
  const sizes = ([] as string[]).concat(params.size ?? []).map((s) => s.toUpperCase()).slice(0, 10);
  const page = Number(first(params.page) ?? 1);
  return {
    q: first(params.q)?.trim().slice(0, 80) || undefined,
    category: first(params.category) || undefined,
    sizes,
    minPrice: toPrice(first(params.min)),
    maxPrice: toPrice(first(params.max)),
    sort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export default async function ShopPage({ searchParams }: PageProps<"/[lang]/shop">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);

  return (
    <div className="container-page py-10">
      <Suspense fallback={<ShopFallback dict={dict} />}>
        <ShopResults searchParams={searchParams} locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

function ShopFallback({ dict }: { dict: Dictionary }) {
  return (
    <>
      <h1 className="font-display text-4xl font-medium">{dict.shop.title}</h1>
      <div className="mt-8 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
        <div className="hidden space-y-3 lg:block" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-6 animate-pulse rounded bg-sand" />
          ))}
        </div>
        <ProductGridSkeleton count={8} />
      </div>
    </>
  );
}

async function ShopResults({
  searchParams,
  locale,
  dict,
}: {
  searchParams: Promise<RawSearchParams>;
  locale: Locale;
  dict: Dictionary;
}) {
  const query = parseQuery(await searchParams);
  const [result, categories, sizes] = await Promise.all([searchProducts(query), getCategories(), getAvailableSizes()]);
  const action = localePath(locale, "/shop");

  const activeCategory = categories.find((c) => c.slug === query.category);
  const heading = query.q
    ? t(dict.shop.searchResultsFor, { query: query.q })
    : activeCategory
      ? locale === "ar"
        ? activeCategory.nameAr
        : activeCategory.nameEn
      : dict.shop.title;

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.category) params.set("category", query.category);
    for (const size of query.sizes) params.append("size", size);
    if (query.minPrice !== undefined) params.set("min", String(query.minPrice));
    if (query.maxPrice !== undefined) params.set("max", String(query.maxPrice));
    if (query.sort !== "newest") params.set("sort", query.sort);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `${action}?${qs}` : action;
  };

  return (
    <>
      <h1 className="font-display text-4xl font-medium">{heading}</h1>
      <div className="mt-8 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
        <aside className="mb-6 lg:mb-0">
          <ShopFilters
            key={pageHref(1)}
            action={action}
            categories={categories.map((c) => ({
              slug: c.slug,
              name: locale === "ar" ? c.nameAr : c.nameEn,
              count: c.productCount,
            }))}
            sizes={sizes}
            current={query}
          />
        </aside>

        <section>
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-4">
            <p className="text-sm text-muted">{plural(result.total, dict.shop.resultsOne, dict.shop.results)}</p>
            <SortSelect key={query.sort} value={query.sort} />
          </div>

          {result.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center">
              <p className="text-base font-medium">{dict.shop.noResults}</p>
              <p className="mt-2 text-sm text-muted">{dict.shop.noResultsHint}</p>
              <Link href={action} className={buttonClasses("outline", "md", "mt-6")}>
                {dict.shop.clear}
              </Link>
            </div>
          ) : (
            <ProductGrid products={result.items} locale={locale} dict={dict} preloadFirst={4} />
          )}

          {result.pageCount > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
              {result.page > 1 ? (
                <Link href={pageHref(result.page - 1)} className={buttonClasses("outline", "sm")}>
                  {dict.shop.previous}
                </Link>
              ) : (
                <span className={buttonClasses("outline", "sm", "pointer-events-none opacity-40")}>{dict.shop.previous}</span>
              )}
              <span className="text-sm text-muted">
                {t(dict.shop.page, { page: result.page, total: result.pageCount })}
              </span>
              {result.page < result.pageCount ? (
                <Link href={pageHref(result.page + 1)} className={buttonClasses("outline", "sm")}>
                  {dict.shop.next}
                </Link>
              ) : (
                <span className={buttonClasses("outline", "sm", "pointer-events-none opacity-40")}>{dict.shop.next}</span>
              )}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
