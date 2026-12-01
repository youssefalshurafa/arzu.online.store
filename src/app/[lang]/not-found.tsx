import Link from "next/link";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { buttonClasses } from "@/components/ui/button";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <p className="ltr-nums font-display text-7xl text-rose">404</p>
      <h1 className="mt-4 font-display text-3xl font-medium">{dict.notFound.title}</h1>
      <p className="mt-2 max-w-sm text-muted">{dict.notFound.text}</p>
      <Link href={localePath(locale, "/")} className={buttonClasses("primary", "md", "mt-8")}>
        {dict.notFound.cta}
      </Link>
    </div>
  );
}
