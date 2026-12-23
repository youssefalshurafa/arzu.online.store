"use client";

import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type View = "list" | "grid";

const OPTIONS = [
  { value: "list", label: "List", icon: List },
  { value: "grid", label: "Grid", icon: LayoutGrid },
] as const;

function rememberView(cookie: string, value: View) {
  document.cookie = `${cookie}=${value}; path=/admin; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/**
 * List / grid switch for admin pages. The choice is remembered in `cookie`, which the page reads
 * back, so it sticks after leaving the page. With `hrefs` the options are links (for pages that
 * read ?view=); otherwise they are buttons that call `onChange`.
 */
export function ViewToggle({
  view,
  cookie,
  hrefs,
  onChange,
  ariaLabel,
}: {
  view: View;
  cookie: string;
  hrefs?: Record<View, string>;
  onChange?: (view: View) => void;
  ariaLabel: string;
}) {
  return (
    <div className="ms-auto inline-flex shrink-0 rounded-lg bg-surface p-0.5 ring-1 ring-line" role="group" aria-label={ariaLabel}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const className = cn(
          "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm",
          view === value ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
        );
        const content = (
          <>
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </>
        );
        return hrefs ? (
          <Link
            key={value}
            href={hrefs[value]}
            onClick={() => rememberView(cookie, value)}
            aria-current={view === value ? "true" : undefined}
            className={className}
          >
            {content}
          </Link>
        ) : (
          <button
            key={value}
            type="button"
            onClick={() => {
              rememberView(cookie, value);
              onChange?.(value);
            }}
            aria-pressed={view === value}
            className={className}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
