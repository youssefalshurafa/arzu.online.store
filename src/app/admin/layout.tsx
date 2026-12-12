import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import "../globals.css";
import { geist } from "../fonts";
import { AdminNav, AdminNavLinks } from "@/components/admin/admin-nav";
import { OrderAlertsControl, OrderAlertsProvider } from "@/components/admin/order-alerts";
import { getSessionUser } from "@/lib/auth-guard";
import { isSuperAdmin } from "@/lib/roles";
import { signOutAction } from "@/actions/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · ARZU Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" dir="ltr" className={geist.variable}>
      <body className="min-h-screen bg-canvas">
        <OrderAlertsProvider>
          <div className="lg:grid lg:min-h-screen lg:grid-cols-[15rem_1fr]">
            <aside className="border-b border-line bg-surface lg:border-e lg:border-b-0">
              <div className="flex h-full flex-col gap-4 p-4 lg:sticky lg:top-0 lg:h-screen">
                <div className="flex items-center justify-between">
                  <Link href="/admin" className="block px-3 py-2">
                    <span className="text-xl font-light tracking-[0.4em]">ARZU</span>
                    <span className="ms-2 rounded bg-rose-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-dark">
                      Admin
                    </span>
                  </Link>
                  <OrderAlertsControl />
                </div>
                <Suspense fallback={<AdminNavLinks pathname={null} />}>
                  <AdminNavForUser />
                </Suspense>
                <div className="mt-auto hidden space-y-2 border-t border-line pt-4 lg:block">
                  <a href="/" target="_blank" className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted hover:text-ink">
                    <ExternalLink className="h-4 w-4" /> View store
                  </a>
                  <Suspense fallback={<div className="h-9" />}>
                    <AdminUser />
                  </Suspense>
                </div>
              </div>
            </aside>
            <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
          </div>
        </OrderAlertsProvider>
      </body>
    </html>
  );
}

/** The "Admins" link is only shown to super admins (the page itself also checks). */
async function AdminNavForUser() {
  const user = await getSessionUser();
  return <AdminNav showAdmins={isSuperAdmin(user?.role)} />;
}

async function AdminUser() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <form action={signOutAction} className="flex items-center justify-between gap-2 px-3">
      <input type="hidden" name="locale" value="en" />
      <span className="truncate text-xs text-muted">{user.email}</span>
      <button type="submit" className="rounded-md p-1.5 text-muted hover:bg-sand hover:text-ink" aria-label="Sign out" title="Sign out">
        <LogOut className="h-4 w-4" />
      </button>
    </form>
  );
}
