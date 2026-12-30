"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { takeStock } from "@/lib/stock";
import { TAGS } from "@/lib/data/tags";
import { localePath, isLocale, type Locale } from "@/lib/i18n/config";
import { loadDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/interpolate";
import { checkoutSchema } from "@/lib/validation";
import { getPaymentProvider } from "@/lib/payments";
import { loadShippingSettings } from "@/lib/data/settings";
import { shippingFeeFor } from "@/lib/shipping-settings";
import { sendNewOrderWhatsApp } from "@/lib/order-alerts";
import { publicSiteOrigin } from "@/lib/site-url";
import { metaRequestContext, sendMetaPurchase } from "@/lib/meta-capi";
import type { PixelPurchase } from "@/lib/fbq";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export type CheckoutFieldErrors = Partial<
  Record<"customerName" | "customerPhone" | "customerEmail" | "shippingZoneId" | "city" | "streetAddress", string>
>;

export type CheckoutState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: CheckoutFieldErrors }
  | { status: "success"; redirectTo: string; orderNumber: string; purchase: PixelPurchase };

class CheckoutError extends Error {}

const ORDER_COUNTER_ID = "order";
const ORDER_NUMBER_START = 10001;

function fieldMessage(code: string, dict: Dictionary): string {
  const map: Record<string, string> = dict.validation;
  return map[code] ?? dict.validation.required;
}

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const rawLocale = String(formData.get("locale") ?? "en");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const dict = await loadDictionary(locale);

  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    items = [];
  }

  const parsed = checkoutSchema.safeParse({
    customerName: formData.get("customerName") ?? "",
    customerPhone: formData.get("customerPhone") ?? "",
    customerEmail: formData.get("customerEmail") ?? "",
    shippingZoneId: formData.get("shippingZoneId") ?? "",
    city: formData.get("city") ?? "",
    streetAddress: formData.get("streetAddress") ?? "",
    notes: formData.get("notes") ?? "",
    paymentMethod: formData.get("paymentMethod") ?? "COD",
    locale,
    items,
  });

  if (!parsed.success) {
    const fieldErrors: CheckoutFieldErrors = {};
    let itemsInvalid = false;
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "items") itemsInvalid = true;
      else if (typeof field === "string" && !(field in fieldErrors)) {
        fieldErrors[field as keyof CheckoutFieldErrors] = fieldMessage(issue.message, dict);
      }
    }
    return {
      status: "error",
      message: itemsInvalid ? dict.checkout.emptyCart : dict.checkout.errors.fixFields,
      fieldErrors,
    };
  }

  const input = parsed.data;
  const provider = getPaymentProvider(input.paymentMethod);
  if (!provider.isEnabled()) {
    return { status: "error", message: dict.checkout.errors.generic };
  }

  // Merge duplicate lines and lock rows in a stable order to avoid deadlocks.
  const quantities = new Map<string, number>();
  for (const line of input.items) {
    quantities.set(line.variantId, (quantities.get(line.variantId) ?? 0) + line.quantity);
  }
  const variantIds = [...quantities.keys()].sort();

  const [session, shippingSettings] = await Promise.all([auth(), loadShippingSettings()]);
  const userId = session?.user?.id ?? null;

  let order: { id: string; orderNumber: string; accessToken: string; subtotal: number; total: number; governorate: string };
  let modelCodes: string[] = [];
  let touchedSlugs: string[] = [];

  try {
    const result = await db.$transaction(async (tx) => {
      const zone = await tx.shippingZone.findFirst({ where: { id: input.shippingZoneId, isActive: true } });
      if (!zone) throw new CheckoutError(dict.checkout.errors.zone);
      // Fixed rate for everywhere, or this governorate's own fee (Admin → Shipping zones).
      const shippingFee = shippingFeeFor(shippingSettings, zone.shippingFee);

      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: {
          id: true,
          productId: true,
          stockGroup: true,
          size: true,
          color: true,
          product: {
            select: { id: true, slug: true, modelCode: true, titleEn: true, titleAr: true, price: true, images: true, isActive: true },
          },
        },
      });
      const byId = new Map(variants.map((v) => [v.id, v]));

      const orderItems = [];
      let subtotal = 0;

      for (const variantId of variantIds) {
        const quantity = quantities.get(variantId)!;
        const variant = byId.get(variantId);
        if (!variant || !variant.product.isActive) {
          throw new CheckoutError(dict.checkout.unavailableRemoved);
        }

        // Atomic conditional decrement: succeeds only if enough stock remains. Linked sizes
        // (e.g. S and M, one physical piece) are decremented together; throwing below rolls
        // back any partial update.
        if (!(await takeStock(tx, variant, quantity))) {
          const current = await tx.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } });
          const title = locale === "ar" ? variant.product.titleAr : variant.product.titleEn;
          throw new CheckoutError(
            t(dict.checkout.errors.stock, { item: title, size: variant.size, available: current?.stock ?? 0 }),
          );
        }

        subtotal += variant.product.price * quantity;
        orderItems.push({
          productId: variant.product.id,
          variantId: variant.id,
          modelCode: variant.product.modelCode,
          titleEn: variant.product.titleEn,
          titleAr: variant.product.titleAr,
          size: variant.size,
          color: variant.color,
          imageUrl: variant.product.images[0] ?? null,
          quantity,
          unitPrice: variant.product.price,
        });
      }

      const counter = await tx.counter.upsert({
        where: { id: ORDER_COUNTER_ID },
        create: { id: ORDER_COUNTER_ID, value: ORDER_NUMBER_START },
        update: { value: { increment: 1 } },
      });

      const created = await tx.order.create({
        data: {
          orderNumber: `ARZ-${counter.value}`,
          userId,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail ?? null,
          shippingZoneId: zone.id,
          governorate: locale === "ar" ? zone.governorateAr : zone.governorateEn,
          city: input.city,
          streetAddress: input.streetAddress,
          notes: input.notes ?? null,
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
          paymentMethod: input.paymentMethod,
          locale,
          items: { create: orderItems },
        },
        select: { id: true, orderNumber: true, accessToken: true, subtotal: true, total: true, governorate: true },
      });

      return {
        created,
        slugs: [...new Set(variants.map((v) => v.product.slug))],
        modelCodes: [...new Set(orderItems.map((item) => item.modelCode))],
      };
    });
    order = result.created;
    touchedSlugs = result.slugs;
    modelCodes = result.modelCodes;
  } catch (error) {
    if (error instanceof CheckoutError) return { status: "error", message: error.message };
    console.error("placeOrder failed", error);
    return { status: "error", message: dict.checkout.errors.generic };
  }

  // Stock changed: refresh cached product data so storefront availability is current.
  updateTag(TAGS.products);
  for (const slug of touchedSlugs) updateTag(TAGS.product(slug));

  // Tell the store on WhatsApp (if CallMeBot is set up), after the customer has their answer.
  const origin = await publicSiteOrigin();
  const pieces = [...quantities.values()].reduce((sum, quantity) => sum + quantity, 0);
  const { id, orderNumber, total, governorate } = order;
  after(() => sendNewOrderWhatsApp({ id, orderNumber, total, governorate, pieces, paymentMethod: input.paymentMethod }, origin));

  // Meta Purchase: products only (no shipping). The browser sends it too, with the same event ID.
  const purchase: PixelPurchase = { eventId: orderNumber, value: order.subtotal, contentIds: modelCodes, numItems: pieces };
  const metaContext = await metaRequestContext();
  if (metaContext) {
    const customer = { name: input.customerName, phone: input.customerPhone };
    const sourceUrl = `${origin}${localePath(locale, "/checkout")}`;
    after(() => sendMetaPurchase(purchase, customer, metaContext, sourceUrl));
  }

  const confirmationPath = localePath(locale, `/order/${order.accessToken}`);

  if (input.paymentMethod !== "COD") {
    try {
      const payment = await provider.initiate({
        orderId: order.id,
        orderNumber: order.orderNumber,
        amountEGP: order.total,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
      });
      if (payment.kind === "redirect") {
        return { status: "success", redirectTo: payment.url, orderNumber: order.orderNumber, purchase };
      }
    } catch (error) {
      // The order exists (unpaid); the customer lands on the confirmation page and can pay on delivery.
      console.error("Payment initiation failed", error);
    }
  }

  return { status: "success", redirectTo: confirmationPath, orderNumber: order.orderNumber, purchase };
}
