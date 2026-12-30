import "server-only";

import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { META_PIXEL_ID, PIXEL_CURRENCY, type PixelPurchase } from "@/lib/fbq";
import { toInternationalPhone } from "@/lib/validation";

// Meta Conversions API: the order's Purchase, sent from the server with the same event ID as
// the browser's (Meta keeps one). Needs META_CAPI_TOKEN; without it nothing is sent.

const GRAPH_API = "https://graph.facebook.com/v27.0";
const TIMEOUT_MS = 10_000;

/** What the browser sent with the checkout request; helps Meta match the order to the ad click. */
export type MetaRequestContext = { clientIp?: string; userAgent?: string; fbp?: string; fbc?: string };

const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");

/** Reads the request details while the request is still available (before after()). */
export async function metaRequestContext(): Promise<MetaRequestContext | null> {
  if (!process.env.META_CAPI_TOKEN) return null;
  const [requestHeaders, cookieStore] = await Promise.all([headers(), cookies()]);
  return {
    clientIp: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || undefined,
    userAgent: requestHeaders.get("user-agent") ?? undefined,
    fbp: cookieStore.get("_fbp")?.value,
    fbc: cookieStore.get("_fbc")?.value,
  };
}

/** First and last name as Meta expects them before hashing: lowercase letters only. */
function nameParts(fullName: string) {
  const words = fullName
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean);
  return { first: words[0], last: words.length > 1 ? words[words.length - 1] : undefined };
}

/** Never throws: a failure is logged and the order is unaffected. */
export async function sendMetaPurchase(
  purchase: PixelPurchase,
  customer: { name: string; phone: string },
  context: MetaRequestContext,
  sourceUrl: string,
) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return;

  const { first, last } = nameParts(customer.name);
  const body = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: purchase.eventId,
        action_source: "website",
        event_source_url: sourceUrl,
        user_data: {
          // Digits only, with the 20 country code, e.g. 201151205806.
          ph: [sha256(toInternationalPhone(customer.phone))],
          fn: first ? [sha256(first)] : undefined,
          ln: last ? [sha256(last)] : undefined,
          country: [sha256("eg")],
          client_ip_address: context.clientIp,
          client_user_agent: context.userAgent,
          fbp: context.fbp,
          fbc: context.fbc,
        },
        custom_data: {
          currency: PIXEL_CURRENCY,
          value: purchase.value,
          content_ids: purchase.contentIds,
          content_type: "product",
          num_items: purchase.numItems,
        },
      },
    ],
    // Shows the event under Events Manager -> Test events. Leave unset in normal use.
    test_event_code: process.env.META_CAPI_TEST_CODE || undefined,
  };

  try {
    // The token goes in the query string, as Meta documents; the URL is never logged.
    const response = await fetch(`${GRAPH_API}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      console.error(`Meta CAPI Purchase ${purchase.eventId} failed: HTTP ${response.status} ${detail}`);
    }
  } catch (error) {
    console.error(`Meta CAPI Purchase ${purchase.eventId} failed:`, error instanceof Error ? error.message : error);
  }
}
