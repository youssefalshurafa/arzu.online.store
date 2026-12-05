import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard, LogOut } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { getSessionUser } from "@/lib/auth-guard";
import { isAdminRole } from "@/lib/roles";
import { getOrdersForUser } from "@/lib/data/orders";
import { userHasPassword } from "@/lib/password-reset";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { plural, t } from "@/lib/i18n/interpolate";
import { formatDate, formatEGP } from "@/lib/format";
import { OrderStatusBadge } from "@/components/store/order-status";
import { AccountPasswordForm } from "@/components/store/password-forms";
import { Button, buttonClasses } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.account.title, robots: { index: false } };
}

export default async function AccountPage() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-3xl py-14">
      <h1 className="font-display text-4xl font-medium">{dict.account.title}</h1>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-sand" />}>
        <AccountContent locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function AccountContent({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const user = await getSessionUser();
  if (!user) redirect(`${localePath(locale, "/login")}?callbackUrl=${encodeURIComponent(localePath(locale, "/account"))}`);

  const [orders, hasPassword] = await Promise.all([getOrdersForUser(user.id), userHasPassword(user.id)]);

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <p className="font-medium">{t(dict.account.hello, { name: user.name ?? user.email ?? "" })}</p>
          <p className="text-sm text-muted" dir="ltr">
            {user.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdminRole(user.role) && (
            <Link href="/admin" className={buttonClasses("primary", "sm")}>
              <LayoutDashboard className="h-4 w-4" /> {dict.account.adminDashboard}
            </Link>
          )}
          <form action={signOutAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="h-4 w-4 rtl:rotate-180" /> {dict.account.signOut}
            </Button>
          </form>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{dict.account.orders}</h2>
        {orders.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">
            {dict.account.noOrders}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-32 flex-1">
                  <p className="ltr-nums font-medium">{order.orderNumber}</p>
                  <p className="text-xs text-muted">
                    {formatDate(order.createdAt, locale)} · {plural(order._count.items, dict.cart.itemsOne, dict.cart.items)}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} label={dict.status[order.status]} />
                <p className="w-28 text-end text-sm font-medium">{formatEGP(order.total, locale)}</p>
                <Link href={localePath(locale, `/order/${order.accessToken}`)} className={buttonClasses("outline", "sm")}>
                  {dict.account.viewOrder}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">{hasPassword ? dict.password.changeTitle : dict.password.setTitle}</h2>
        <div className="mt-4 rounded-2xl border border-line bg-surface p-5">
          <AccountPasswordForm hasPassword={hasPassword} />
        </div>
      </section>
    </>
  );
}
