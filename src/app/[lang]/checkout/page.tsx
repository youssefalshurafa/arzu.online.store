import type { Metadata } from "next";
import { getShippingZones } from "@/lib/data/catalog";
import { getShippingSettings } from "@/lib/data/settings";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { getPaymentOptions } from "@/lib/payments";
import { CheckoutForm } from "@/components/store/checkout-form";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage() {
  const locale = await getLocale();
  const [dict, zones, shipping] = await Promise.all([getDictionary(locale), getShippingZones(), getShippingSettings()]);

  return (
    <div className="container-page py-10">
      <h1 className="mb-8 font-display text-4xl font-medium">{dict.checkout.title}</h1>
      <CheckoutForm zones={zones} payments={getPaymentOptions()} shipping={shipping} />
    </div>
  );
}
