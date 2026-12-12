import type { Metadata } from "next";
import Link from "next/link";
import { Check, MessageCircle, RotateCcw, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getRestockRequests, type RestockGroup } from "@/lib/data/admin";
import { deleteRestockRequest, markRestockNotified, reopenRestockRequest } from "@/actions/admin/restock";
import { publicSiteOrigin } from "@/lib/site-url";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { buildRestockMessage, whatsAppLink } from "@/lib/whatsapp";
import { toInternationalPhone } from "@/lib/validation";
import { formatDate } from "@/lib/format";
import { Card, PageHeader } from "@/components/admin/ui";
import { RecheckAlerts } from "@/components/admin/order-alerts";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Restock requests" };

const isReady = (group: RestockGroup) => group.stock !== null && group.stock > 0 && group.product.isActive;

function StockChip({ group }: { group: RestockGroup }) {
  const [text, tone] =
    group.stock === null
      ? ["Size removed", "bg-sand text-muted ring-line"]
      : !group.product.isActive
        ? ["Product hidden", "bg-sand text-muted ring-line"]
        : group.stock > 0
          ? [`Back in stock · ${group.stock} ${group.stock === 1 ? "piece" : "pieces"}`, "bg-success/10 text-success ring-success/20"]
          : ["Still sold out", "bg-danger/5 text-danger ring-danger/20"];
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", tone)}>{text}</span>;
}

export default async function RestockRequestsPage({ searchParams }: PageProps<"/admin/restock">) {
  await requireAdmin();
  const params = await searchParams;
  const view = params.view === "notified" ? "notified" : "waiting";
  const [groups, origin] = await Promise.all([getRestockRequests(view), publicSiteOrigin()]);
  const people = groups.reduce((sum, g) => sum + g.requests.length, 0);
  const readyPeople = groups.filter(isReady).reduce((sum, g) => sum + g.requests.length, 0);

  const messageLink = (group: RestockGroup, phone: string, requestLocale: string) => {
    const locale: Locale = isLocale(requestLocale) ? requestLocale : "en";
    const title = locale === "ar" ? group.product.titleAr : group.product.titleEn;
    const size = group.color ? `${group.size} / ${group.color}` : group.size;
    const url = `${origin}${localePath(locale, `/product/${group.product.slug}`)}`;
    return whatsAppLink(buildRestockMessage({ modelCode: group.product.modelCode, title, size }, locale, url), toInternationalPhone(phone));
  };

  return (
    <>
      <RecheckAlerts token={`${view}:${people}:${readyPeople}`} />
      <PageHeader
        title="Restock requests"
        description="Customers who tapped “Notify me when available” on a sold-out size. When the size is back in stock, message them on WhatsApp, then mark them notified."
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {(
          [
            ["waiting", "Waiting", "/admin/restock"],
            ["notified", "Notified", "/admin/restock?view=notified"],
          ] as const
        ).map(([value, label, href]) => (
          <Link
            key={value}
            href={href}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm",
              view === value ? "bg-ink text-white" : "bg-surface text-ink-soft ring-1 ring-line hover:ring-ink",
            )}
          >
            {label}
          </Link>
        ))}
        {view === "waiting" && people > 0 && (
          <p className="ms-2 text-sm text-muted">
            {people} {people === 1 ? "customer" : "customers"} waiting
            {readyPeople > 0 && (
              <>
                {" · "}
                <b className="text-success">{readyPeople} can be told now</b>
              </>
            )}
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted">
          {view === "waiting"
            ? "Nobody is waiting. When a customer asks to be notified about a sold-out size, they appear here."
            : "No notified requests yet."}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {groups.map((group) => {
            const ready = isReady(group);
            return (
              <Card key={group.key} className="overflow-hidden">
                <section aria-label={`#${group.product.modelCode} size ${group.size}`}>
                  <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line p-4", ready && "bg-success/5")}>
                    <div className="relative aspect-3/4 w-12 shrink-0 overflow-hidden rounded-md bg-sand">
                      <ProductImage src={group.product.image} alt="" fill sizes="48px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">
                        <Link href={`/admin/products/${group.product.id}`} className="font-semibold hover:underline">
                          #{group.product.modelCode}
                        </Link>
                        <span className="text-muted"> · {group.product.titleEn}</span>
                      </p>
                      <p className="text-sm">
                        Size <b className="ltr-nums">{group.size}</b>
                        {group.color && ` · ${group.color}`} · {group.requests.length}{" "}
                        {view === "waiting" ? "waiting" : "notified"}
                      </p>
                    </div>
                    <StockChip group={group} />
                    {view === "waiting" && (
                      <form action={markRestockNotified.bind(null, group.requests.map((r) => r.id))}>
                        <button type="submit" className={buttonClasses("outline", "sm")}>
                          <Check className="h-4 w-4" /> Mark all notified
                        </button>
                      </form>
                    )}
                  </div>
                  <ul className="divide-y divide-line">
                    {group.requests.map((request) => (
                      <li key={request.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="ltr-nums font-medium">{request.phone}</p>
                          <p className="text-xs text-muted">
                            {request.user ? `${request.user.name} (${request.user.email})` : "Guest"} ·{" "}
                            {request.locale === "ar" ? "Arabic" : "English"} · asked {formatDate(request.createdAt, "en", true)}
                            {request.notifiedAt && ` · notified ${formatDate(request.notifiedAt, "en", true)}`}
                          </p>
                        </div>
                        {view === "waiting" ? (
                          <>
                            {ready && (
                              <a
                                href={messageLink(group, request.phone, request.locale)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonClasses("primary", "sm", "bg-[#1f9d55]! hover:bg-[#188046]!")}
                              >
                                <MessageCircle className="h-4 w-4" /> WhatsApp
                              </a>
                            )}
                            <form action={markRestockNotified.bind(null, [request.id])}>
                              <button type="submit" className={buttonClasses("outline", "sm")}>
                                <Check className="h-4 w-4" /> Notified
                              </button>
                            </form>
                          </>
                        ) : (
                          <form action={reopenRestockRequest.bind(null, request.id)}>
                            <button type="submit" className={buttonClasses("ghost", "sm")}>
                              <RotateCcw className="h-4 w-4" /> Back to waiting
                            </button>
                          </form>
                        )}
                        <form action={deleteRestockRequest.bind(null, request.id)}>
                          <button
                            type="submit"
                            aria-label={`Delete request from ${request.phone}`}
                            title="Delete"
                            className="rounded-md p-2 text-muted hover:bg-sand hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </section>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
