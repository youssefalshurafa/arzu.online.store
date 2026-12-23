"use client";

import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { ADMIN_PRODUCTS_VIEW_COOKIE } from "@/lib/constants";
import { cn } from "@/lib/utils";

type View = "list" | "grid";

function rememberView(value: View) {
  document.cookie = `${ADMIN_PRODUCTS_VIEW_COOKIE}=${value}; path=/admin; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** List / grid switch for Admin → Products. The choice is remembered in a cookie, so it sticks after editing a product. */
export function ProductsViewToggle({ view, listHref, gridHref }: { view: View; listHref: string; gridHref: string }) {
  const options = [
    { value: "list" as const, label: "List", icon: List, href: listHref },
    { value: "grid" as const, label: "Grid", icon: LayoutGrid, href: gridHref },
  ];

  return (
    <div className="ms-auto inline-flex rounded-lg bg-surface p-0.5 ring-1 ring-line" role="group" aria-label="Products view">
      {options.map(({ value, label, icon: Icon, href }) => (
        <Link
          key={value}
          href={href}
          onClick={() => rememberView(value)}
          aria-current={view === value ? "true" : undefined}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm",
            view === value ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </Link>
      ))}
    </div>
  );
}
