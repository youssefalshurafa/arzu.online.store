import Link from "next/link";
import { ProductImage } from "./product-image";
import { Price } from "./price";
import { QuickAddSizes } from "./quick-add-sizes";
import { discountPercent } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { ProductCardData } from "@/lib/data/catalog";

type ProductCardProps = {
  product: ProductCardData;
  locale: Locale;
  labels: { soldOut: string; sale: string };
  preload?: boolean;
};

export function ProductCard({ product, locale, labels, preload = false }: ProductCardProps) {
  const href = localePath(locale, `/product/${product.slug}`);
  const title = locale === "ar" ? product.titleAr : product.titleEn;
  const soldOut = product.variants.every((v) => v.stock <= 0);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const [primary, secondary] = product.images;

  return (
    <article className="group flex flex-col">
      <Link href={href} className="relative block overflow-hidden rounded-xl bg-sand" aria-label={title}>
        <div className="relative aspect-3/4">
          <ProductImage
            src={primary}
            alt={title}
            fill
            preload={preload}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={
              secondary
                ? "object-cover transition-opacity duration-500 group-hover:opacity-0"
                : "object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            }
          />
          {secondary ? (
            <ProductImage
              src={secondary}
              alt=""
              aria-hidden
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          ) : null}
        </div>

        <span className="ltr-nums absolute inset-s-2.5 top-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-medium tracking-wider text-ink shadow-sm backdrop-blur">
          #{product.modelCode}
        </span>
        {soldOut ? (
          <span className="absolute inset-e-2.5 top-2.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white">
            {labels.soldOut}
          </span>
        ) : discount > 0 ? (
          <span className="absolute inset-e-2.5 top-2.5 rounded-full bg-rose px-2.5 py-1 text-[11px] font-medium text-white">
            {labels.sale} −{discount}%
          </span>
        ) : null}
      </Link>

      <div className="mt-3 flex flex-1 flex-col gap-1.5">
        <Link href={href} className="line-clamp-2 text-sm leading-snug text-ink hover:underline underline-offset-4">
          {title}
        </Link>
        <Price price={product.price} compareAtPrice={product.compareAtPrice} locale={locale} size="sm" />
        <QuickAddSizes product={product} href={href} />
      </div>
    </article>
  );
}
