import type { Metadata } from "next";
import Link from "next/link";
import { Link2, PackageMinus } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getDashboardStats } from "@/lib/data/admin";
import { formatDate, formatEGP } from "@/lib/format";
import { LOW_STOCK_THRESHOLD, ORDER_STATUSES } from "@/lib/constants";
import { Card, PageHeader, StatCard, tableClasses } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { StockEditor } from "@/components/admin/stock-editor";
import { OrderStatusBadge } from "@/components/store/order-status";
import en from "@/lib/i18n/dictionaries/en";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const stats = await getDashboardStats();
  const pending = stats.statusCounts.PENDING ?? 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description="Store performance at a glance. Revenue excludes cancelled orders."
        actions={
          <Link href="/admin/stock" className={buttonClasses("primary", "md")}>
            <PackageMinus className="h-4 w-4" /> Record a sale
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatEGP(stats.totalRevenue)}
          hint={`${stats.orderCount} ${stats.orderCount === 1 ? "order" : "orders"} · ${formatEGP(stats.deliveredRevenue)} delivered`}
        />
        <StatCard label="This month" value={formatEGP(stats.monthRevenue)} hint="Since the 1st, excl. cancelled" />
        <Link href="/admin/orders?status=PENDING" className="block">
          <StatCard label="Pending orders" value={pending} hint="Waiting for confirmation call" tone={pending ? "rose" : "default"} />
        </Link>
        <Link href="/admin/products?status=low" className="block">
          <StatCard
            label="Low stock alerts"
            value={stats.lowStockCount}
            hint={`Sizes with ≤ ${LOW_STOCK_THRESHOLD} pieces · ${stats.productCount} active products`}
            tone={stats.lowStockCount ? "warn" : "default"}
          />
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {ORDER_STATUSES.map((status) => (
          <Link
            key={status}
            href={`/admin/orders?status=${status}`}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink"
          >
            {en.status[status]}
            <span className="rounded-full bg-sand px-2 text-xs font-semibold">{stats.statusCounts[status] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 2xl:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm text-muted hover:text-ink">
              View all →
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted">No orders yet.</Card>
          ) : (
            <div className={tableClasses.wrapper}>
              <table className={tableClasses.table}>
                <thead className={tableClasses.thead}>
                  <tr>
                    <th className={tableClasses.th}>Order</th>
                    <th className={tableClasses.th}>Customer</th>
                    <th className={tableClasses.th}>Status</th>
                    <th className={`${tableClasses.th} text-end`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((order) => (
                    <tr key={order.id} className={tableClasses.row}>
                      <td className={tableClasses.td}>
                        <Link href={`/admin/orders/${order.id}`} className="font-medium hover:underline">
                          {order.orderNumber}
                        </Link>
                        <p className="text-xs text-muted">{formatDate(order.createdAt, "en", true)}</p>
                      </td>
                      <td className={tableClasses.td}>
                        {order.customerName}
                        <p className="text-xs text-muted">{order.governorate}</p>
                      </td>
                      <td className={tableClasses.td}>
                        <OrderStatusBadge status={order.status} label={en.status[order.status]} />
                      </td>
                      <td className={`${tableClasses.td} text-end font-medium`}>{formatEGP(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Low stock</h2>
            <Link href="/admin/products?status=low" className="text-sm text-muted hover:text-ink">
              All low-stock products →
            </Link>
          </div>
          {stats.lowStock.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted">All sizes are well stocked.</Card>
          ) : (
            <div className={tableClasses.wrapper}>
              <table className={tableClasses.table}>
                <thead className={tableClasses.thead}>
                  <tr>
                    <th className={tableClasses.th}>Product</th>
                    <th className={tableClasses.th}>Size</th>
                    <th className={tableClasses.th}>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lowStock.map((variant) => (
                    <tr key={variant.id} className={tableClasses.row}>
                      <td className={tableClasses.td}>
                        <Link href={`/admin/products/${variant.product.id}`} className="font-medium hover:underline">
                          #{variant.product.modelCode}
                        </Link>
                        <p className="max-w-56 truncate text-xs text-muted">
                          {variant.product.titleEn}
                          {!variant.product.isActive && " · inactive"}
                        </p>
                      </td>
                      <td className={tableClasses.td}>
                        <span
                          className={cn("inline-flex items-center gap-1", variant.stock === 0 ? "font-semibold text-danger" : "font-medium")}
                          title={variant.linked ? "Linked sizes: one piece, one shared stock count" : undefined}
                        >
                          {variant.linked && <Link2 className="h-3.5 w-3.5" aria-label="Linked sizes" />}
                          {variant.size}
                        </span>
                        {variant.color && <span className="text-xs text-muted"> · {variant.color}</span>}
                      </td>
                      <td className={tableClasses.td}>
                        <StockEditor variantId={variant.id} stock={variant.stock} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
