"use client";

import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ShopSort } from "@/lib/data/catalog";

export const SHOP_FORM_ID = "shop-filters";

type ShopFiltersProps = {
  action: string;
  /** In display order; subcategories follow their section and are indented. */
  categories: { slug: string; name: string; count: number; isSubcategory?: boolean }[];
  sizes: string[];
  current: { q?: string; category?: string; sizes: string[]; minPrice?: number; maxPrice?: number; sort: ShopSort };
};

/** Builds a clean query string from the filter form (drops empty fields and page). */
function useFilterSubmit(action: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      const text = String(value).trim();
      if (text !== "" && !(key === "sort" && text === "newest")) params.append(key, text);
    }
    const query = params.toString();
    startTransition(() => router.push(query ? `${action}?${query}` : action, { scroll: false }));
  };

  const clear = () => startTransition(() => router.push(action, { scroll: false }));

  return { onSubmit, clear, pending };
}

export function ShopFilters({ action, categories, sizes, current }: ShopFiltersProps) {
  const { dict } = useDictionary();
  const { onSubmit, clear, pending } = useFilterSubmit(action);
  const autoSubmit = (event: { currentTarget: { form: HTMLFormElement | null } }) => event.currentTarget.form?.requestSubmit();
  const hasFilters = Boolean(current.category || current.sizes.length || current.minPrice || current.maxPrice || current.q);

  return (
    <details className="group rounded-2xl border border-line bg-surface lg:border-0 lg:bg-transparent" open>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium lg:hidden">
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" /> {dict.shop.showFilters}
        </span>
        <span className="text-muted transition-transform group-open:rotate-180">⌄</span>
      </summary>

      <form
        id={SHOP_FORM_ID}
        onSubmit={onSubmit}
        className={cn("space-y-7 px-4 pb-5 lg:px-0 lg:pb-0", pending && "opacity-60")}
        aria-busy={pending}
      >
        {current.q && <input type="hidden" name="q" value={current.q} />}

        <fieldset>
          <legend className="mb-3 text-xs font-semibold uppercase tracking-widest">{dict.shop.category}</legend>
          <div className="space-y-1">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-sand">
              <input
                type="radio"
                name="category"
                value=""
                defaultChecked={!current.category}
                onChange={autoSubmit}
                className="accent-ink"
              />
              {dict.shop.allCategories}
            </label>
            {categories.map((category) => (
              <label
                key={category.slug}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-sand",
                  category.isSubcategory && "ms-5",
                )}
              >
                <input
                  type="radio"
                  name="category"
                  value={category.slug}
                  defaultChecked={current.category === category.slug}
                  onChange={autoSubmit}
                  className="accent-ink"
                />
                <span className="flex-1">{category.name}</span>
                <span className="ltr-nums text-xs text-muted">{category.count}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {sizes.length > 0 && (
          <fieldset>
            <legend className="mb-3 text-xs font-semibold uppercase tracking-widest">{dict.shop.size}</legend>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => (
                <label key={size} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="size"
                    value={size}
                    defaultChecked={current.sizes.includes(size)}
                    onChange={autoSubmit}
                    className="peer sr-only"
                  />
                  <span className="ltr-nums inline-flex h-9 min-w-11 items-center justify-center rounded-full border border-line bg-surface px-3 text-xs font-medium transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-ink hover:border-ink">
                    {size}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-3 text-xs font-semibold uppercase tracking-widest">{dict.shop.price}</legend>
          <div className="flex items-center gap-2">
            <input
              type="number"
              name="min"
              min={0}
              inputMode="numeric"
              placeholder={dict.shop.min}
              defaultValue={current.minPrice}
              aria-label={dict.shop.min}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-ink focus:outline-none"
            />
            <span className="text-muted">–</span>
            <input
              type="number"
              name="max"
              min={0}
              inputMode="numeric"
              placeholder={dict.shop.max}
              defaultValue={current.maxPrice}
              aria-label={dict.shop.max}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-ink focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="mt-3 w-full">
            {dict.shop.apply}
          </Button>
        </fieldset>

        {hasFilters && (
          <button
            type="button"
            onClick={clear}
            className="text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            {dict.shop.clear}
          </button>
        )}
      </form>
    </details>
  );
}

export function SortSelect({ value }: { value: ShopSort }) {
  const { dict } = useDictionary();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-muted sm:inline">{dict.shop.sort}</span>
      <select
        name="sort"
        form={SHOP_FORM_ID}
        defaultValue={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="select-chevron h-10 appearance-none rounded-full border border-line bg-surface bg-[length:16px] bg-no-repeat ps-4 pe-9 text-sm focus:border-ink focus:outline-none"
      >
        <option value="newest">{dict.shop.sortNewest}</option>
        <option value="price-asc">{dict.shop.sortPriceAsc}</option>
        <option value="price-desc">{dict.shop.sortPriceDesc}</option>
      </select>
    </label>
  );
}
