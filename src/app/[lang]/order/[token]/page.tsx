import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, MessageCircle } from "lucide-react";
import { getOrderByToken } from "@/lib/data/orders";
import { getSiteContent } from "@/lib/content/queries";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/interpolate";
import { formatDate, formatEGP } from "@/lib/format";
import { buildOrderWhatsAppMessage, whatsAppLink } from "@/lib/whatsapp";
import { ProductImage } from "@/components/store/product-image";
import { CopyButton } from "@/components/store/copy-button";
import { OrderStatusBadge, OrderSteps } from "@/components/store/order-status";
import { buttonClasses } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrderPage({ params }: PageProps<"/[lang]/order/[token]">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-3xl py-10 md:py-14">
      <Suspense
        fallback={
          <div className="animate-pulse space-y-4" aria-hidden>
            <div className="mx-auto h-12 w-12 rounded-full bg-sand" />
            <div className="mx-auto h-8 w-2/3 rounded bg-sand" />
            <div className="h-64 rounded-2xl bg-sand" />
          </div>
        }
      >
        <OrderDetails params={params} locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function OrderDetails({
  params,
  locale,
  dict,
}: {
  params: Promise<{ token: string }>;
  locale: Locale;
  dict: Dictionary;
}) {
  const { token } = await params;
  const [order, content] = await Promise.all([getOrderByToken(token), getSiteContent()]);
  if (!order) notFound();

  const [subtitleBefore, subtitleAfter = ""] = dict.confirmation.subtitle.split("{phone}");

  const whatsapp = whatsAppLink(
    buildOrderWhatsAppMessage(
      {
        ...order,
        items: order.items.map((item) => ({
          modelCode: item.modelCode,
          title: locale === "ar" ? item.titleAr : item.titleEn,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      },
      locale,
    ),
    content.footer.whatsapp,
  );

  return (
    <>
      <header className="text-center">
        <CircleCheck className="mx-auto h-12 w-12 text-success" strokeWidth={1.4} />
        <h1 className="mt-4 font-display text-3xl font-medium md:text-4xl">
          {order.status === "PENDING" ? dict.confirmation.title : dict.track.title}
        </h1>
        {order.status === "PENDING" && (
          <p className="mt-2 text-muted">
            {subtitleBefore}
            <span className="ltr-nums font-medium text-ink">{order.customerPhone}</span>
            {subtitleAfter}
          </p>
        )}
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">{dict.confirmation.orderNumber}</p>
            <p className="ltr-nums mt-1 text-2xl font-semibold tracking-wide">{order.orderNumber}</p>
          </div>
          <CopyButton value={order.orderNumber} label={dict.confirmation.copy} copiedLabel={dict.confirmation.copied} />
        </div>
        <p className="mt-2 text-xs text-muted">{dict.confirmation.track}</p>

        <div className="mt-6">
          <OrderSteps status={order.status} labels={dict.status} />
        </div>

        <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">{dict.confirmation.status}</dt>
            <dd className="mt-1">
              <OrderStatusBadge status={order.status} label={dict.status[order.status]} />
            </dd>
          </div>
          <div>
            <dt className="text-muted">{dict.confirmation.placedOn}</dt>
            <dd className="mt-1">{formatDate(order.createdAt, locale, true)}</dd>
          </div>
          <div>
            <dt className="text-muted">{dict.confirmation.payment}</dt>
            <dd className="mt-1">{order.paymentMethod === "COD" ? dict.checkout.cod : order.paymentMethod}</dd>
          </div>
          <div className="sm:col-span-3">
            <dt className="text-muted">{dict.confirmation.deliverTo}</dt>
            <dd className="mt-1">
              {order.customerName} — {order.streetAddress}, {order.city}, {order.governorate}
              {order.shippingZone && (
                <span className="block text-xs text-muted">{t(dict.checkout.estimated, { days: order.shippingZone.estimatedDays })}</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-base font-semibold">{dict.confirmation.items}</h2>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item) => {
            const title = locale === "ar" ? item.titleAr : item.titleEn;
            const content = (
              <>
                <div className="relative aspect-3/4 w-14 shrink-0 overflow-hidden rounded-md bg-sand">
                  <ProductImage src={item.imageUrl} alt={title} fill sizes="56px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{title}</p>
                  <p className="text-xs text-muted">
                    <span className="ltr-nums">#{item.modelCode}</span> · <span className="ltr-nums">{item.size}</span>
                    {item.color ? ` · ${item.color}` : ""} · <span className="ltr-nums">×{item.quantity}</span>
                  </p>
                </div>
                <p className="text-sm font-medium">{formatEGP(item.unitPrice * item.quantity, locale)}</p>
              </>
            );
            return (
              <li key={item.id}>
                {item.product ? (
                  <Link href={localePath(locale, `/product/${item.product.slug}`)} className="flex gap-3 py-3 hover:opacity-80">
                    {content}
                  </Link>
                ) : (
                  <div className="flex gap-3 py-3">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{dict.checkout.subtotal}</dt>
            <dd>{formatEGP(order.subtotal, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{dict.checkout.shippingFee}</dt>
            <dd>{formatEGP(order.shippingFee, locale)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>{dict.checkout.total}</dt>
            <dd>{formatEGP(order.total, locale)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-2xl bg-[#e8f5ee] p-5 text-center sm:p-6">
        <p className="text-sm text-ink-soft">{dict.confirmation.whatsappHint}</p>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("primary", "lg", "mt-4 bg-[#1f9d55]! hover:bg-[#188046]!")}
        >
          <MessageCircle className="h-5 w-5" /> {dict.confirmation.whatsapp}
        </a>
      </section>

      <div className="mt-8 text-center">
        <Link href={localePath(locale, "/shop")} className={buttonClasses("outline")}>
          {dict.confirmation.continue}
        </Link>
      </div>
    </>
  );
}
