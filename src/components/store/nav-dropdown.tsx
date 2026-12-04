"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { MouseEvent } from "react";

type NavDropdownProps = {
  label: string;
  href: string;
  items: { href: string; label: string }[];
  linkClassName: string;
};

/**
 * Desktop nav entry for a section with subcategories (e.g. Kids → Boys, Girls).
 * The list opens on hover and while a link inside has keyboard focus.
 */
export function NavDropdown({ label, href, items, linkClassName }: NavDropdownProps) {
  // A link clicked with the mouse keeps focus, which would hold the list open after the
  // page changes. Keyboard activation (detail 0) keeps focus where the user left it.
  const releaseFocus = (event: MouseEvent) => {
    if (event.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  return (
    <li className="group relative" onClick={releaseFocus}>
      <Link href={href} className={`${linkClassName} inline-flex items-center gap-1`}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 transition-transform group-focus-within:rotate-180 group-hover:rotate-180" aria-hidden />
      </Link>
      <div className="invisible absolute inset-s-0 top-full z-10 min-w-44 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <ul className="rounded-xl border border-line bg-surface p-1.5 shadow-lg">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-sand hover:text-ink"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
