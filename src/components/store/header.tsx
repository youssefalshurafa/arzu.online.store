import Link from "next/link";
import Form from "next/form";
import { Search, UserRound } from "lucide-react";
import { categoryTree, getCategories } from "@/lib/data/catalog";
import { getSiteContent } from "@/lib/content/queries";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { CartButton } from "./cart-button";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { NavDropdown } from "./nav-dropdown";

export async function Header() {
  const locale = await getLocale();
  const [dict, categories, content] = await Promise.all([getDictionary(locale), getCategories(), getSiteContent()]);
  const announcement = content.announcement.enabled ? content.announcement.text[locale] : "";
  const name = (c: { nameEn: string; nameAr: string }) => (locale === "ar" ? c.nameAr : c.nameEn);
  const navCategories = categoryTree(categories)
    .filter((c) => c.productCount > 0)
    .map((c) => ({
      slug: c.slug,
      name: name(c),
      children: c.children.filter((child) => child.productCount > 0).map((child) => ({ slug: child.slug, name: name(child) })),
    }));
  const categoryHref = (slug: string) => localePath(locale, `/shop?category=${slug}`);
  const navLinkClass = "whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-ink-soft hover:bg-sand hover:text-ink";

  return (
    <header className="sticky top-0 z-40">
      {announcement && <div className="bg-ink px-4 py-2 text-center text-[12px] tracking-wide text-white/90">{announcement}</div>}
      <div className="border-b border-line bg-canvas/90 backdrop-blur supports-backdrop-filter:bg-canvas/80">
        <div className="container-page flex h-16 items-center gap-3">
          <MobileMenu categories={navCategories} />

          <Link
            href={localePath(locale, "/")}
            lang="en"
            className="wordmark shrink-0 text-xl font-light tracking-[0.4em] text-ink sm:text-2xl"
            aria-label="ARZU"
          >
            ARZU
          </Link>

          <Form action={localePath(locale, "/shop")} className="relative ms-auto hidden w-full max-w-md md:block" role="search">
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              name="q"
              placeholder={dict.nav.searchPlaceholder}
              aria-label={dict.nav.search}
              className="h-10 w-full rounded-full border border-line bg-surface ps-9 pe-4 text-sm placeholder:text-muted/80 focus:border-ink focus:outline-none"
            />
          </Form>

          <div className="ms-auto flex items-center gap-1 md:ms-4">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <Link
              href={localePath(locale, "/account")}
              className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-sand sm:inline-flex"
              aria-label={dict.nav.account}
            >
              <UserRound className="h-5 w-5" strokeWidth={1.6} />
            </Link>
            <CartButton />
          </div>
        </div>

        <nav className="hidden border-t border-line/70 lg:block" aria-label={dict.nav.shop}>
          <ul className="container-page flex h-11 items-center justify-center gap-1">
            <li>
              <Link href={localePath(locale, "/shop")} className={navLinkClass}>
                {dict.nav.allProducts}
              </Link>
            </li>
            {navCategories.map((category) =>
              category.children.length === 0 ? (
                <li key={category.slug}>
                  <Link href={categoryHref(category.slug)} className={navLinkClass}>
                    {category.name}
                  </Link>
                </li>
              ) : (
                <NavDropdown
                  key={category.slug}
                  label={category.name}
                  href={categoryHref(category.slug)}
                  items={category.children.map((child) => ({ href: categoryHref(child.slug), label: child.name }))}
                  linkClassName={navLinkClass}
                />
              ),
            )}
            <li>
              <Link href={localePath(locale, "/track")} className={navLinkClass}>
                {dict.nav.trackOrder}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="container-page pb-3 md:hidden">
          <Form action={localePath(locale, "/shop")} className="relative" role="search">
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              name="q"
              placeholder={dict.nav.searchPlaceholder}
              aria-label={dict.nav.search}
              className="h-10 w-full rounded-full border border-line bg-surface ps-9 pe-4 text-sm placeholder:text-muted/80 focus:border-ink focus:outline-none"
            />
          </Form>
        </div>
      </div>
    </header>
  );
}
