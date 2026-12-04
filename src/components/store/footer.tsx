import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { categoryTree, getCategories } from "@/lib/data/catalog";
import { getFooterPages, getSiteContent } from "@/lib/content/queries";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";

export async function Footer() {
  const locale = await getLocale();
  const [dict, categories, content, pages] = await Promise.all([
    getDictionary(locale),
    getCategories(),
    getSiteContent(),
    getFooterPages(),
  ]);
  const { footer } = content;
  const socials = [
    { label: "Instagram", href: footer.instagram },
    { label: "Facebook", href: footer.facebook },
    { label: "TikTok", href: footer.tiktok },
  ].filter((s) => s.href);
  const hasContact = Boolean(footer.whatsapp || footer.phone || footer.email || socials.length);

  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <p lang="en" className="wordmark text-2xl font-light tracking-[0.4em]">
            ARZU
          </p>
          {footer.tagline[locale] && <p className="max-w-sm text-sm leading-relaxed text-muted">{footer.tagline[locale]}</p>}
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink">{dict.footer.shop}</h3>
          <ul className="space-y-2 text-sm text-muted">
            {categoryTree(categories).map((category) => (
              <li key={category.id}>
                <Link href={localePath(locale, `/shop?category=${category.slug}`)} className="hover:text-ink">
                  {locale === "ar" ? category.nameAr : category.nameEn}
                </Link>
                {category.children.length > 0 && (
                  <ul className="mt-2 space-y-2 border-s border-line ps-3">
                    {category.children.map((child) => (
                      <li key={child.id}>
                        <Link href={localePath(locale, `/shop?category=${child.slug}`)} className="hover:text-ink">
                          {locale === "ar" ? child.nameAr : child.nameEn}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink">{dict.footer.help}</h3>
          <ul className="space-y-2 text-sm text-muted">
            <li>
              <Link href={localePath(locale, "/track")} className="hover:text-ink">
                {dict.nav.trackOrder}
              </Link>
            </li>
            {pages.map((page) => (
              <li key={page.slug}>
                <Link href={localePath(locale, `/pages/${page.slug}`)} className="hover:text-ink">
                  {locale === "ar" ? page.titleAr : page.titleEn}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {hasContact && (
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink">{dict.footer.contact}</h3>
            <ul className="space-y-2 text-sm text-muted">
              {footer.whatsapp && (
                <li>
                  <a
                    href={`https://wa.me/${footer.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-ink"
                  >
                    <MessageCircle className="h-4 w-4" /> {dict.footer.whatsapp}
                  </a>
                </li>
              )}
              {footer.phone && (
                <li>
                  <a href={`tel:${footer.phone.replace(/[^\d+]/g, "")}`} className="ltr-nums inline-flex items-center gap-1.5 hover:text-ink">
                    <Phone className="h-4 w-4" /> {footer.phone}
                  </a>
                </li>
              )}
              {footer.email && (
                <li>
                  <a href={`mailto:${footer.email}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                    <Mail className="h-4 w-4" /> {footer.email}
                  </a>
                </li>
              )}
              {socials.map((social) => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-xs text-muted">© ARZU · {dict.footer.rights}</p>
      </div>
    </footer>
  );
}
