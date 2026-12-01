"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FileText, LayoutDashboard, LayoutTemplate, Package, Tags, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/shipping", label: "Shipping zones", icon: Truck },
  { href: "/admin/content", label: "Site content", icon: LayoutTemplate },
  { href: "/admin/pages", label: "Pages", icon: FileText },
];

/** The nav links; `pathname` is null while the current URL is not known yet (static shell). */
export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
      {links.map(({ href, label, icon: Icon, exact }) => {
        const active =
          pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-ink text-white" : "text-ink-soft hover:bg-sand hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Highlights the current section. Render inside <Suspense> (the URL is request data on dynamic routes). */
export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}
