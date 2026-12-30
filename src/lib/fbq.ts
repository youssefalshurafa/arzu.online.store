// Meta Pixel (browser events). Only product data is ever sent from here: never names,
// phone numbers, emails or addresses. The order's Purchase is also sent from the server,
// hashed, by src/lib/meta-capi.ts with the same event ID, so Meta counts it once.

export const META_PIXEL_ID = "1044101848219003";
export const PIXEL_CURRENCY = "EGP";

/**
 * Pages whose address is a private link (the customer's order page, password reset,
 * admin invitation). The pixel sends the page address with every event, so nothing is
 * tracked on them.
 */
export const PIXEL_PRIVATE_PATH = /^\/(?:ar\/)?(?:order|reset-password|invite)\//;

/** The Purchase sent from the browser right after an order is saved (see placeOrder). */
export type PixelPurchase = { eventId: string; value: number; contentIds: string[]; numItems: number };

type PixelProduct = { modelCode: string; price: number };
type PixelData = Record<string, string | number | string[]>;

declare global {
  interface Window {
    fbq?: (command: "track", event: string, data?: PixelData, options?: { eventID: string }) => void;
  }
}

function track(event: string, data?: PixelData, options?: { eventID: string }) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  if (PIXEL_PRIVATE_PATH.test(window.location.pathname)) return;
  if (options) window.fbq("track", event, data ?? {}, options);
  else if (data) window.fbq("track", event, data);
  else window.fbq("track", event);
}

export function trackPageView() {
  track("PageView");
}

export function trackViewContent(product: PixelProduct) {
  track("ViewContent", {
    content_ids: [product.modelCode],
    content_type: "product",
    value: product.price,
    currency: PIXEL_CURRENCY,
  });
}

export function trackAddToCart(product: PixelProduct, quantity: number) {
  track("AddToCart", {
    content_ids: [product.modelCode],
    content_type: "product",
    value: product.price * quantity,
    currency: PIXEL_CURRENCY,
  });
}

export function trackInitiateCheckout(items: (PixelProduct & { quantity: number })[]) {
  track("InitiateCheckout", {
    content_ids: [...new Set(items.map((item) => item.modelCode))],
    content_type: "product",
    value: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    currency: PIXEL_CURRENCY,
  });
}

/** Sent once per order: a flag in sessionStorage stops a repeat in this tab. */
export function trackPurchase(purchase: PixelPurchase) {
  const key = `arzu-pixel-purchase:${purchase.eventId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Storage blocked: still send it; Meta drops a repeat with the same event ID.
  }
  track(
    "Purchase",
    {
      content_ids: purchase.contentIds,
      content_type: "product",
      value: purchase.value,
      num_items: purchase.numItems,
      currency: PIXEL_CURRENCY,
    },
    { eventID: purchase.eventId },
  );
}
