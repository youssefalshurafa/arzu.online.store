import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminOrders } from "@/lib/data/admin";
import { formatDate, formatEGP } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/constants";
import { publicSiteOrigin } from "@/lib/site-url";
import { toInternationalPhone } from "@/lib/validation";
import { buildCustomerMessage, CUSTOMER_MESSAGE_LABELS, orderPageUrls, suggestedCustomerMessage, whatsAppLink } from "@/lib/whatsapp";
import { PageHeader, Pagination, tableClasses } from "@/components/admin/ui";
import { OrderStatusBadge } from "@/components/store/order-status";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import en from "@/lib/i18n/dictionaries/en";
import type { OrderStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const params = await searchParams;
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status = (ORDER_STATUSES as string[]).includes(statusParam) ? (statusParam as OrderStatus) : undefined;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Number(params.page) || 1;

  const [{ orders, total, pageCount, statusCounts }, origin] = await Promise.all([
    getAdminOrders({ status, q: q || undefined, page }),
    publicSiteOrigin(),
  ]);
  const allCount = Object.values(statusCounts).reduce((sum, n) => sum + (n ?? 0), 0);

  const href = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const merged = { status, q, page, ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value !== undefined && value !== "" && !(key === "page" && Number(value) <= 1)) sp.set(key, String(value));
    }
    const qs = sp.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  const tabs: { value?: OrderStatus; label: string; count: number }[] = [
    { label: "All", count: allCount },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: en.status[s], count: statusCounts[s] ?? 0 })),
  ];

  return (
    <>
      <PageHeader title="Orders" description={`${total} ${status ? en.status[status].toLowerCase() : ""} orders`} />

      <div className="mb-4 flex flex-wrap gap-1 border-b border-line">
        {tabs.map((tab) => {
          const active = tab.value === status;
          return (
            <Link
              key={tab.label}
              href={href({ status: tab.value, page: 1 })}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm",
                active ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {tab.label}
              <span className="rounded-full bg-sand px-2 text-xs">{tab.count}</span>
            </Link>
          );
        })}
      </div>

      <form className="mb-4 flex gap-2" action="/admin/orders">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Order number, name or phone"
          className="h-10 w-72 rounded-lg border border-line bg-surface px-3 text-sm focus:border-ink focus:outline-none"
        />
        <button type="submit" className={buttonClasses("outline", "sm", "h-10")}>
          Search
        </button>
        {q && (
          <Link href={href({ q: undefined, page: 1 })} className={buttonClasses("ghost", "sm", "h-10")}>
            Clear
          </Link>
        )}
      </form>

      <div className={tableClasses.wrapper}>
        <table className={tableClasses.table}>
          <thead className={tableClasses.thead}>
            <tr>
              <th className={tableClasses.th}>Order</th>
              <th className={tableClasses.th}>Customer</th>
              <th className={tableClasses.th}>Delivery</th>
              <th className={tableClasses.th}>Payment</th>
              <th className={tableClasses.th}>Status</th>
              <th className={`${tableClasses.th} text-end`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted">
                  No orders found.
                </td>
              </tr>
            )}
            {orders.map((order) => (
              <tr key={order.id} className={tableClasses.row}>
                <td className={tableClasses.td}>
                  <Link href={`/admin/orders/${order.id}`} className="font-medium hover:underline">
                    {order.orderNumber}
                  </Link>
                  <p className="text-xs text-muted">
                    {formatDate(order.createdAt, "en", true)} · {order._count.items} items
                  </p>
                </td>
                <td className={tableClasses.td}>
                  {order.customerName}
                  <span className="flex items-center gap-2">
                    <a href={`tel:${order.customerPhone}`} className="text-xs text-muted hover:text-ink">
                      {order.customerPhone}
                    </a>
                    <CustomerWhatsAppLink order={order} origin={origin} />
                  </span>
                </td>
                <td className={tableClasses.td}>
                  {order.governorate}
                  <p className="text-xs text-muted">{order.city}</p>
                </td>
                <td className={tableClasses.td}>
                  {order.paymentMethod}
                  <p className={cn("text-xs", order.paymentStatus === "PAID" ? "text-success" : "text-muted")}>
                    {order.paymentStatus.toLowerCase()}
                  </p>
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

      <Pagination page={page} pageCount={pageCount} href={(p) => href({ page: p })} />
    </>
  );
}

type ListedOrder = Awaited<ReturnType<typeof getAdminOrders>>["orders"][number];

/** Opens WhatsApp with the message for the order's current status, in the customer's language. */
function CustomerWhatsAppLink({ order, origin }: { order: ListedOrder; origin: string }) {
  const kind = suggestedCustomerMessage(order.status);
  const locale = order.locale === "ar" ? "ar" : "en";
  const message = buildCustomerMessage(kind, order, locale, orderPageUrls(origin, order.accessToken)[locale]);
  const label = `WhatsApp: “${CUSTOMER_MESSAGE_LABELS[kind]}” message`;

  return (
    <a
      href={whatsAppLink(message, toInternationalPhone(order.customerPhone))}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={label}
      className="-m-1 rounded-full p-1 text-[#1f9d55] hover:bg-[#e8f5ee]"
    >
      <MessageCircle className="h-3.5 w-3.5" />
    </a>
  );
}
