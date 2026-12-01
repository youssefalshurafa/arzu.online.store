import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getCategories } from "@/lib/data/catalog";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { storeWhatsAppNumber } from "@/lib/whatsapp";

export async function Footer() {
  const locale = await getLocale();
  const [dict, categories] = await Promise.all([getDictionary(locale), getCategories()]);
  const whatsapp = storeWhatsAppNumber();

  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3 lg:col-span-2">
          <p lang="en" className="wordmark text-2xl font-light tracking-[0.4em]">ARZU</p>
          <p className="max-w-sm text-sm leading-relaxed text-muted">{dict.footer.tagline}</p>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink">{dict.footer.shop}</h3>
          <ul className="space-y-2 text-sm text-muted">
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={localePath(locale, `/shop?category=${category.slug}`)} className="hover:text-ink">
                  {locale === "ar" ? category.nameAr : category.nameEn}
                </Link>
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
            <li>{dict.footer.shipping}</li>
            <li>{dict.footer.exchange}</li>
            {whatsapp && (
              <li>
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-ink"
                >
                  <MessageCircle className="h-4 w-4" /> {dict.footer.whatsapp}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-xs text-muted">
          © ARZU · {dict.footer.rights}
        </p>
      </div>
    </footer>
  );
}
