"use client";

import { Globe } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { LOCALE_COOKIE, localePath, stripLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Switches between /path (English) and /ar/path (Arabic), keeping the current page and query. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, dict } = useDictionary();
  const target = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      lang={target}
      onClick={() => {
        const { pathname, search } = window.location;
        // Remember the choice, so the store stops following the phone's language.
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
        // A full navigation, because the root layout (lang/dir) changes.
        window.location.assign(localePath(target, stripLocale(pathname)) + search);
      }}
      className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-ink hover:bg-sand", className)}
    >
      <Globe className="h-4 w-4" strokeWidth={1.6} aria-hidden />
      {dict.nav.language}
    </button>
  );
}
