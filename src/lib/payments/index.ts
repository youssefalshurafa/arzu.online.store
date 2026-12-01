import "server-only";
import type { PaymentMethod } from "@/generated/prisma/enums";

/**
 * Payment providers are modular: checkout only offers providers whose
 * `isEnabled()` returns true, and order creation asks the provider what to do
 * next. Cash on delivery needs no external call. Paymob and Fawry stay hidden
 * ("coming soon") until their credentials are configured in the environment;
 * then `initiate` returns the provider's hosted-payment page. Payment status is
 * confirmed by an admin from the order page (Mark as paid). Verify both
 * integrations against the providers' sandbox before enabling them in production.
 */

export type PaymentInitResult =
  | { kind: "none" }
  | { kind: "redirect"; url: string };

export type PaymentOrderInfo = {
  orderId: string;
  orderNumber: string;
  amountEGP: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
};

export interface PaymentProvider {
  method: PaymentMethod;
  isEnabled(): boolean;
  initiate(order: PaymentOrderInfo): Promise<PaymentInitResult>;
}

const cashOnDelivery: PaymentProvider = {
  method: "COD",
  isEnabled: () => true,
  initiate: async () => ({ kind: "none" }),
};

const paymob: PaymentProvider = {
  method: "PAYMOB",
  isEnabled: () => Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_INTEGRATION_ID && process.env.PAYMOB_IFRAME_ID),
  async initiate(order) {
    const apiBase = "https://accept.paymob.com/api";
    const post = async <T>(path: string, body: unknown): Promise<T> => {
      const res = await fetch(`${apiBase}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Paymob ${path} failed with ${res.status}`);
      return res.json() as Promise<T>;
    };

    const amountCents = order.amountEGP * 100;
    const { token } = await post<{ token: string }>("/auth/tokens", { api_key: process.env.PAYMOB_API_KEY });
    const paymobOrder = await post<{ id: number }>("/ecommerce/orders", {
      auth_token: token,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: "EGP",
      merchant_order_id: order.orderNumber,
      items: [],
    });
    const [firstName, ...rest] = order.customerName.split(" ");
    const paymentKey = await post<{ token: string }>("/acceptance/payment_keys", {
      auth_token: token,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: paymobOrder.id,
      currency: "EGP",
      integration_id: Number(process.env.PAYMOB_INTEGRATION_ID),
      billing_data: {
        first_name: firstName || "NA",
        last_name: rest.join(" ") || "NA",
        email: order.customerEmail || "na@arzu.local",
        phone_number: order.customerPhone,
        apartment: "NA",
        floor: "NA",
        street: "NA",
        building: "NA",
        shipping_method: "NA",
        postal_code: "NA",
        city: "NA",
        country: "EG",
        state: "NA",
      },
    });
    return {
      kind: "redirect",
      url: `${apiBase}/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey.token}`,
    };
  },
};

const fawry: PaymentProvider = {
  method: "FAWRY",
  isEnabled: () => Boolean(process.env.FAWRY_MERCHANT_CODE && process.env.FAWRY_SECURITY_KEY),
  async initiate(order) {
    const { createHash } = await import("node:crypto");
    const merchantCode = process.env.FAWRY_MERCHANT_CODE!;
    const securityKey = process.env.FAWRY_SECURITY_KEY!;
    const baseUrl = process.env.FAWRY_BASE_URL || "https://atfawry.fawrystaging.com";
    const returnUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/track`;
    const amount = order.amountEGP.toFixed(2);
    const itemId = order.orderNumber;
    // merchantCode + merchantRefNum + customerProfileId (empty for guests) + returnUrl + itemId + quantity + price + key
    const signature = createHash("sha256")
      .update(`${merchantCode}${order.orderNumber}${returnUrl}${itemId}1${amount}${securityKey}`)
      .digest("hex");

    const chargeRequest = {
      merchantCode,
      merchantRefNum: order.orderNumber,
      customerMobile: order.customerPhone,
      customerEmail: order.customerEmail ?? undefined,
      customerName: order.customerName,
      chargeItems: [{ itemId, description: `ARZU order ${order.orderNumber}`, price: amount, quantity: 1 }],
      returnUrl,
      signature,
    };
    const res = await fetch(`${baseUrl}/fawrypay-api/api/payments/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(chargeRequest),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Fawry init failed with ${res.status}`);
    const url = (await res.text()).trim();
    return { kind: "redirect", url };
  },
};

const providers: Record<PaymentMethod, PaymentProvider> = {
  COD: cashOnDelivery,
  PAYMOB: paymob,
  FAWRY: fawry,
};

export function getPaymentProvider(method: PaymentMethod): PaymentProvider {
  return providers[method];
}

/** Which methods checkout can offer right now. */
export function getPaymentOptions(): { method: PaymentMethod; enabled: boolean }[] {
  return (Object.keys(providers) as PaymentMethod[]).map((method) => ({
    method,
    enabled: providers[method].isEnabled(),
  }));
}
