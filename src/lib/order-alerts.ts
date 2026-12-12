import "server-only";
import { formatEGP } from "@/lib/format";

/**
 * WhatsApp message to the store's own number when a customer places an order, sent through
 * CallMeBot (https://www.callmebot.com), a free service for messaging your own WhatsApp.
 * Its API key belongs to the phone that activated it, so both are set together:
 * CALLMEBOT_PHONE (international format, e.g. 201001234567) and CALLMEBOT_API_KEY.
 * Only order facts go to the service, never the customer's name, phone or address.
 */
export type NewOrderAlert = {
  id: string;
  orderNumber: string;
  total: number;
  pieces: number;
  governorate: string;
  paymentMethod: string;
};

function alertSettings() {
  const phone = (process.env.CALLMEBOT_PHONE ?? "").replace(/\D/g, "");
  const apiKey = (process.env.CALLMEBOT_API_KEY ?? "").trim();
  return phone && apiKey ? { phone, apiKey } : null;
}

export function newOrderAlertText(order: NewOrderAlert, origin: string): string {
  return [
    `🛍️ New order ${order.orderNumber}`,
    `${formatEGP(order.total)} · ${order.pieces} ${order.pieces === 1 ? "piece" : "pieces"} · ${order.governorate}`,
    order.paymentMethod === "COD" ? "Cash on delivery" : `Payment: ${order.paymentMethod}`,
    `${origin}/admin/orders/${order.id}`,
  ].join("\n");
}

/** Sends the alert if CallMeBot is set up. Never throws: a failed alert must not affect the order. */
export async function sendNewOrderWhatsApp(order: NewOrderAlert, origin: string): Promise<void> {
  const settings = alertSettings();
  if (!settings) return;
  // Built by hand so spaces become %20 (not "+") and emoji / Arabic survive as UTF-8.
  const url =
    "https://api.callmebot.com/whatsapp.php" +
    `?phone=${encodeURIComponent(`+${settings.phone}`)}` +
    `&text=${encodeURIComponent(newOrderAlertText(order, origin))}` +
    `&apikey=${encodeURIComponent(settings.apiKey)}`;
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    const body = await response.text();
    if (!response.ok || /error|invalid/i.test(body)) {
      const reply = body.replace(/<[^>]+>/g, " ").replaceAll(settings.apiKey, "***").replace(/\s+/g, " ").trim();
      console.error(`New-order WhatsApp alert for ${order.orderNumber} failed (HTTP ${response.status}): ${reply.slice(0, 300)}`);
    }
  } catch (error) {
    console.error(`New-order WhatsApp alert for ${order.orderNumber} failed:`, error);
  }
}
