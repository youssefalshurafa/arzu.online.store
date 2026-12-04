import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminOrder } from "@/lib/data/admin";
import { setOrderPaymentStatus } from "@/actions/admin/orders";
import { formatDate, formatEGP } from "@/lib/format";
import { publicSiteOrigin } from "@/lib/site-url";
import { toInternationalPhone } from "@/lib/validation";
import { buildCustomerMessages, orderPageUrls, suggestedCustomerMessage } from "@/lib/whatsapp";
import { Card, PageHeader, tableClasses } from "@/components/admin/ui";
import { CustomerMessage } from "@/components/admin/customer-message";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { OrderStatusBadge } from "@/components/store/order-status";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import en from "@/lib/i18n/dictionaries/en";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  const paid = order.paymentStatus === "PAID";
  const messages = buildCustomerMessages(order, orderPageUrls(await publicSiteOrigin(), order.accessToken));

  return (
    <>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Link href="/admin/orders" className="hover:text-ink">
              ← Orders
            </Link>
            <span>·</span>
            <span>{formatDate(order.createdAt, "en", true)}</span>
            <OrderStatusBadge status={order.status} label={en.status[order.status]} />
          </span>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <div className={tableClasses.wrapper}>
            <table className={tableClasses.table}>
              <thead className={tableClasses.thead}>
                <tr>
                  <th className={tableClasses.th}>Item</th>
                  <th className={tableClasses.th}>Size</th>
                  <th className={tableClasses.th}>Qty</th>
                  <th className={tableClasses.th}>Unit</th>
                  <th className={`${tableClasses.th} text-end`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className={tableClasses.row}>
                    <td className={tableClasses.td}>
                      <div className="flex items-center gap-3">
                        <div className="relative aspect-3/4 w-10 shrink-0 overflow-hidden rounded-md bg-sand">
                          <ProductImage src={item.imageUrl} alt="" fill sizes="40px" className="object-cover" />
                        </div>
                        <div>
                          {item.productId ? (
                            <Link href={`/admin/products/${item.productId}`} className="font-medium hover:underline">
                              #{item.modelCode}
                            </Link>
                          ) : (
                            <span className="font-medium">#{item.modelCode}</span>
                          )}
                          <p className="text-xs text-muted">{item.titleEn}</p>
                        </div>
                      </div>
                    </td>
                    <td className={tableClasses.td}>
                      <span className="font-medium">{item.size}</span>
                      {item.color && <span className="text-xs text-muted"> · {item.color}</span>}
                      {item.variant && <p className="text-xs text-muted">{item.variant.stock} left in stock</p>}
                    </td>
                    <td className={tableClasses.td}>{item.quantity}</td>
                    <td className={tableClasses.td}>{formatEGP(item.unitPrice)}</td>
                    <td className={`${tableClasses.td} text-end font-medium`}>{formatEGP(item.unitPrice * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="space-y-1.5 border-t border-line px-4 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatEGP(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping ({order.governorate})</dt>
                <dd>{formatEGP(order.shippingFee)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatEGP(order.total)}</dd>
              </div>
            </dl>
          </div>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Delivery address</h2>
            <p className="text-sm leading-relaxed">
              {order.streetAddress}
              <br />
              {order.city}, {order.shippingZone ? order.shippingZone.governorateEn : order.governorate}
              {order.shippingZone && (
                <span className="block text-xs text-muted">Estimated delivery: {order.shippingZone.estimatedDays} days</span>
              )}
            </p>
            {order.notes && (
              <div className="mt-4 rounded-lg bg-sand/60 p-3 text-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">Customer notes</p>
                <p className="mt-1 whitespace-pre-line">{order.notes}</p>
              </div>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Status</h2>
            <OrderStatusForm orderId={order.id} status={order.status} />
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Customer</h2>
            <p className="font-medium">{order.customerName}</p>
            <p className="text-sm text-muted" dir="ltr">
              {order.customerPhone}
            </p>
            {order.customerEmail && <p className="text-sm text-muted">{order.customerEmail}</p>}
            <p className="mt-2 text-xs text-muted">
              {order.user ? `Account: ${order.user.email}` : "Guest checkout"} · Language: {order.locale === "ar" ? "Arabic" : "English"}
            </p>
            <a href={`tel:${order.customerPhone}`} className={buttonClasses("outline", "sm", "mt-4 w-full")}>
              <Phone className="h-4 w-4" /> Call
            </a>
            <div className="mt-5 border-t border-line pt-5">
              <CustomerMessage
                // Re-mount when the status or payment changes, so the suggested message follows.
                key={`${order.status}-${order.paymentStatus}`}
                phone={toInternationalPhone(order.customerPhone)}
                messages={messages}
                locale={order.locale === "ar" ? "ar" : "en"}
                suggested={suggestedCustomerMessage(order.status)}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Payment</h2>
            <div className="flex items-center justify-between text-sm">
              <span>{order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod}</span>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", paid ? "bg-success/10 text-success" : "bg-sand text-muted")}>
                {paid ? "Paid" : "Unpaid"}
              </span>
            </div>
            <form action={setOrderPaymentStatus.bind(null, order.id, !paid)} className="mt-3">
              <button type="submit" className={buttonClasses("ghost", "sm", "w-full")}>
                Mark as {paid ? "unpaid" : "paid"}
              </button>
            </form>
          </Card>
        </aside>
      </div>
    </>
  );
}
