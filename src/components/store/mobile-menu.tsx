"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { LanguageSwitcher } from "./language-switcher";
import { localePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type MenuCategory = { slug: string; name: string; children?: MenuCategory[] };
type MobileMenuProps = { categories: MenuCategory[] };

export function MobileMenu({ categories }: MobileMenuProps) {
  const { dict, locale } = useDictionary();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const categoryLink = (c: MenuCategory, sub = false) => ({
    href: localePath(locale, `/shop?category=${c.slug}`),
    label: c.name,
    sub,
  });
  const links = [
    { href: localePath(locale, "/shop"), label: dict.nav.allProducts, sub: false },
    // Subcategories (e.g. Boys, Girls) are listed indented under their section.
    ...categories.flatMap((c) => [categoryLink(c), ...(c.children ?? []).map((child) => categoryLink(child, true))]),
    { href: localePath(locale, "/track"), label: dict.nav.trackOrder, sub: false },
    { href: localePath(locale, "/account"), label: dict.nav.account, sub: false },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand lg:hidden"
        aria-label={dict.nav.menu}
        aria-expanded={open}
      >
        <Menu className="h-5 w-5" strokeWidth={1.6} />
      </button>

      {/* Rendered into <body>: the header's backdrop blur would otherwise confine this
          fixed-position drawer to the header's own height. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={dict.nav.menu}>
            <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setOpen(false)} />
            <nav className="absolute inset-y-0 inset-s-0 flex w-80 max-w-[85vw] flex-col bg-canvas shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <span lang="en" className="wordmark text-lg font-light tracking-[0.35em]">ARZU</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 hover:bg-sand"
                  aria-label={dict.nav.close}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="flex-1 overflow-y-auto px-2 py-3">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "block px-3 text-[15px] hover:bg-sand",
                        link.sub ? "ms-4 rounded-e-lg border-s border-line py-2.5 text-ink-soft" : "rounded-lg py-3 text-ink",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line p-4">
                <LanguageSwitcher />
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
