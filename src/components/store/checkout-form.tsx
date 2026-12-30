"use client";

import { actionFormProps } from "@/lib/submit-without-reset";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, LoaderCircle, ShieldCheck, TriangleExclamationPoint } from "lucide-react";
import { placeOrder, type CheckoutState } from "@/actions/checkout";
import { getCheckoutShipping, validateCart } from "@/actions/cart";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ProductImage } from "./product-image";
import { cartSubtotal, useCart } from "@/lib/cart/store";
import { formatEGP } from "@/lib/format";
import { trackInitiateCheckout, trackPurchase } from "@/lib/fbq";
import { localePath } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/interpolate";
import { cn } from "@/lib/utils";
import type { ShippingZoneOption } from "@/lib/data/catalog";
import type { ShippingSettings } from "@/lib/shipping-settings";
import type { PaymentMethod } from "@/generated/prisma/enums";

type CheckoutFormProps = {
  zones: ShippingZoneOption[];
  payments: { method: PaymentMethod; enabled: boolean }[];
  shipping: ShippingSettings;
};

const initialState: CheckoutState = { status: "idle" };

const PAYMENT_LABELS: Record<PaymentMethod, string> = { COD: "", PAYMOB: "Paymob · Card / Wallet", FAWRY: "Fawry" };

export function CheckoutForm({ zones: initialZones, payments, shipping: initialShipping }: CheckoutFormProps) {
  const { dict, locale } = useDictionary();
  const router = useRouter();
  const { items, hasHydrated, reconcile, clear } = useCart();
  const [state, formAction, pending] = useActionState(placeOrder, initialState);
  const [notice, setNotice] = useState<string | null>(null);
  const [{ zones, shipping }, setShippingData] = useState({ zones: initialZones, shipping: initialShipping });

  // The browser may show a checkout page rendered minutes ago (and this route stays mounted
  // when hidden), so fetch the current shipping rate and governorates every time it is shown.
  useEffect(() => {
    let active = true;
    getCheckoutShipping().then(
      (fresh) => active && setShippingData(fresh),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, []);
  const [values, setValues] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    shippingZoneId: "",
    city: "",
    streetAddress: "",
    notes: "",
    paymentMethod: "COD" as PaymentMethod,
  });
  const [redirecting, setRedirecting] = useState(false);
  const lastValidated = useRef("");
  const handledState = useRef<CheckoutState>(initialState);

  // Refresh prices and stock from the server whenever the cart contents change.
  const signature = items.map((i) => `${i.variantId}:${i.quantity}:${i.price}`).join("|");
  useEffect(() => {
    if (!hasHydrated || items.length === 0 || lastValidated.current === signature) return;
    lastValidated.current = signature;
    validateCart(items.map((i) => ({ variantId: i.variantId, quantity: i.quantity, price: i.price }))).then((result) => {
      if (!result.changed) return;
      reconcile(result.lines, result.removedVariantIds);
      setNotice(result.removedVariantIds.length ? dict.checkout.unavailableRemoved : dict.checkout.pricesUpdated);
    });
  }, [hasHydrated, items, signature, reconcile, dict]);

  // Meta Pixel: InitiateCheckout each time the checkout form is shown with items in the cart.
  const hasItems = items.length > 0;
  useEffect(() => {
    if (hasHydrated && hasItems) trackInitiateCheckout(useCart.getState().items);
  }, [hasHydrated, hasItems]);

  // Order placed: empty the cart and go to the confirmation (or hosted payment) page.
  // The ref guard matters because this route stays mounted (hidden) after navigating away,
  // and effects run again when the customer comes back to checkout.
  useEffect(() => {
    if (state.status !== "success" || handledState.current === state) return;
    handledState.current = state;
    // Sent here, before leaving: the confirmation page's address is the order's private link.
    trackPurchase(state.purchase);
    setRedirecting(true);
    clear();
    if (/^https?:\/\//.test(state.redirectTo)) window.location.assign(state.redirectTo);
    else router.replace(state.redirectTo);
    return () => setRedirecting(false);
  }, [state, clear, router]);

  const set = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));

  const zone = zones.find((z) => z.id === values.shippingZoneId);
  const subtotal = cartSubtotal(items);
  // Fixed rate: same fee everywhere (known before choosing a governorate).
  const flatRate = shipping.mode === "flat";
  const shippingFee = flatRate ? shipping.flatFee : (zone?.shippingFee ?? 0);
  const feeKnown = flatRate || Boolean(zone);
  const total = subtotal + shippingFee;
  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  if (!hasHydrated || redirecting) {
    return (
      <div className="flex min-h-80 items-center justify-center text-muted" aria-busy>
        <LoaderCircle className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-dashed border-line px-6 py-16 text-center">
        <p className="text-muted">{dict.checkout.emptyCart}</p>
        <Link href={localePath(locale, "/shop")} className={buttonClasses("primary", "md", "mt-6")}>
          {dict.cart.emptyCta}
        </Link>
      </div>
    );
  }

  return (
    <form {...actionFormProps(formAction)} className="grid gap-10 lg:grid-cols-[1fr_24rem]" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })))}
      />

      <div className="space-y-8">
        {notice && (
          <p className="flex items-start gap-2 rounded-xl bg-rose-soft px-4 py-3 text-sm text-rose-dark" role="status">
            <TriangleExclamationPoint className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
          </p>
        )}

        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-5 text-base font-semibold">{dict.checkout.contact}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={dict.checkout.fullName} htmlFor="customerName" error={fieldErrors.customerName} className="sm:col-span-2">
              <Input
                id="customerName"
                name="customerName"
                autoComplete="name"
                required
                value={values.customerName}
                onChange={set("customerName")}
                invalid={Boolean(fieldErrors.customerName)}
              />
            </Field>
            <Field label={dict.checkout.phone} htmlFor="customerPhone" error={fieldErrors.customerPhone} hint={dict.checkout.phoneHint}>
              <Input
                id="customerPhone"
                name="customerPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                dir="ltr"
                placeholder="01X XXXX XXXX"
                required
                value={values.customerPhone}
                onChange={set("customerPhone")}
                invalid={Boolean(fieldErrors.customerPhone)}
                className="text-start rtl:text-end"
              />
            </Field>
            <Field label={dict.checkout.email} htmlFor="customerEmail" error={fieldErrors.customerEmail}>
              <Input
                id="customerEmail"
                name="customerEmail"
                type="email"
                autoComplete="email"
                dir="ltr"
                value={values.customerEmail}
                onChange={set("customerEmail")}
                invalid={Boolean(fieldErrors.customerEmail)}
                className="rtl:text-end"
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-5 text-base font-semibold">{dict.checkout.shipping}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={dict.checkout.governorate}
              htmlFor="shippingZoneId"
              error={fieldErrors.shippingZoneId}
              hint={zone ? t(dict.checkout.estimated, { days: zone.estimatedDays }) : undefined}
            >
              <Select
                id="shippingZoneId"
                name="shippingZoneId"
                required
                value={values.shippingZoneId}
                onChange={set("shippingZoneId")}
                invalid={Boolean(fieldErrors.shippingZoneId)}
              >
                <option value="">{dict.checkout.selectGovernorate}</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {locale === "ar" ? z.governorateAr : z.governorateEn}
                    {flatRate ? "" : ` — ${formatEGP(z.shippingFee, locale)}`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={dict.checkout.city} htmlFor="city" error={fieldErrors.city}>
              <Input
                id="city"
                name="city"
                autoComplete="address-level2"
                required
                value={values.city}
                onChange={set("city")}
                invalid={Boolean(fieldErrors.city)}
              />
            </Field>
            <Field label={dict.checkout.street} htmlFor="streetAddress" error={fieldErrors.streetAddress} className="sm:col-span-2">
              <Input
                id="streetAddress"
                name="streetAddress"
                autoComplete="street-address"
                required
                value={values.streetAddress}
                onChange={set("streetAddress")}
                invalid={Boolean(fieldErrors.streetAddress)}
              />
            </Field>
            <Field label={dict.checkout.notes} htmlFor="notes" className="sm:col-span-2">
              <Textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder={dict.checkout.notesPlaceholder}
                value={values.notes}
                onChange={set("notes")}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-5 text-base font-semibold">{dict.checkout.payment}</h2>
          <div className="space-y-3">
            {payments.map(({ method, enabled }) => {
              const checked = values.paymentMethod === method;
              const Icon = method === "COD" ? Banknote : CreditCard;
              return (
                <label
                  key={method}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-4",
                    enabled ? "cursor-pointer" : "cursor-not-allowed opacity-55",
                    checked ? "border-ink bg-canvas" : "border-line",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={checked}
                    disabled={!enabled}
                    onChange={set("paymentMethod")}
                    className="accent-ink"
                  />
                  <Icon className="h-5 w-5 text-ink-soft" strokeWidth={1.6} />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{method === "COD" ? dict.checkout.cod : PAYMENT_LABELS[method]}</span>
                    {method === "COD" && <span className="block text-xs text-muted">{dict.checkout.codHint}</span>}
                  </span>
                  {!enabled && (
                    <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] text-muted">{dict.checkout.comingSoon}</span>
                  )}
                </label>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-44 lg:self-start">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-4 text-base font-semibold">{dict.checkout.summary}</h2>
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const title = locale === "ar" ? item.titleAr : item.titleEn;
              return (
                <li key={item.variantId} className="flex gap-3 py-3">
                  <div className="relative aspect-3/4 w-14 shrink-0 overflow-hidden rounded-md bg-sand">
                    <ProductImage src={item.image} alt={title} fill sizes="56px" className="object-cover" />
                    <span className="ltr-nums absolute top-0 inset-e-0 rounded-bl-md bg-ink px-1.5 text-[10px] font-semibold text-white rtl:rounded-bl-none rtl:rounded-br-md">
                      ×{item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{title}</p>
                    <p className="text-xs text-muted">
                      <span className="ltr-nums">#{item.modelCode}</span> · <span className="ltr-nums">{item.size}</span>
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatEGP(item.price * item.quantity, locale)}</p>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{dict.checkout.subtotal}</dt>
              <dd>{formatEGP(subtotal, locale)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{dict.checkout.shippingFee}</dt>
              <dd>
                {feeKnown ? (
                  shippingFee === 0 ? (
                    dict.checkout.free
                  ) : (
                    formatEGP(shippingFee, locale)
                  )
                ) : (
                  <span className="text-muted">{dict.checkout.selectToCalculate}</span>
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>{dict.checkout.total}</dt>
              <dd>{formatEGP(total, locale)}</dd>
            </div>
          </dl>

          {state.status === "error" && (
            <p className="mt-4 rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
              {state.message}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-5 w-full" loading={pending}>
            {pending ? dict.checkout.placing : `${dict.checkout.placeOrder} · ${formatEGP(total, locale)}`}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="h-4 w-4" /> {dict.checkout.codHint}
          </p>
        </div>
      </aside>
    </form>
  );
}
