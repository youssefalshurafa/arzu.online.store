"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, ClipboardList, FileText, LayoutDashboard, LayoutTemplate, Package, PackageMinus, Tags, Truck, UserCog, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOrderAlerts } from "@/components/admin/order-alerts";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/stock", label: "Quick stock", icon: PackageMinus },
  { href: "/admin/restock", label: "Restock requests", icon: BellRing },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/shipping", label: "Shipping zones", icon: Truck },
  { href: "/admin/content", label: "Site content", icon: LayoutTemplate },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/admins", label: "Admins", icon: Users, superOnly: true },
  { href: "/admin/account", label: "My account", icon: UserCog },
];

type NavProps = { showAdmins?: boolean };

/** The nav links; `pathname` is null while the current URL is not known yet (static shell). */
export function AdminNavLinks({ pathname, showAdmins = false }: NavProps & { pathname: string | null }) {
  // Kept up to date by the new-order alerts: orders waiting for confirmation, and customers
  // waiting for a size that is back in stock.
  const alerts = useOrderAlerts();
  const badges: Record<string, { count: number; label: string }> = {
    "/admin/orders": { count: alerts?.pending ?? 0, label: "waiting for confirmation" },
    "/admin/restock": { count: alerts?.restockReady ?? 0, label: "customers to tell their size is back" },
  };
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
      {links
        .filter((link) => !link.superOnly || showAdmins)
        .map(({ href, label, icon: Icon, exact }) => {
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
              {(badges[href]?.count ?? 0) > 0 && (
                <span
                  className="ms-auto min-w-5 rounded-full bg-rose px-1.5 text-center text-[11px] leading-5 font-semibold text-white"
                  aria-label={`${badges[href].count} ${badges[href].label}`}
                >
                  {badges[href].count}
                </span>
              )}
            </Link>
          );
        })}
    </nav>
  );
}

/** Highlights the current section. Render inside <Suspense> (the URL is request data on dynamic routes). */
export function AdminNav({ showAdmins = false }: NavProps) {
  return <AdminNavLinks pathname={usePathname()} showAdmins={showAdmins} />;
}
