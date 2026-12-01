"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { loadDictionary } from "@/lib/i18n/dictionaries";
import { normalizeEgyptianPhone } from "@/lib/validation";
import { toLatinDigits } from "@/lib/utils";

export type TrackState = { error?: string };

export async function trackOrderAction(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const rawLocale = String(formData.get("locale") ?? "en");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const dict = await loadDictionary(locale);

  const digits = toLatinDigits(String(formData.get("orderNumber") ?? "")).replace(/\D/g, "");
  const phone = normalizeEgyptianPhone(String(formData.get("phone") ?? ""));
  if (!digits || !phone) return { error: dict.track.notFound };

  const order = await db.order.findFirst({
    where: { orderNumber: `ARZ-${digits}`, customerPhone: phone },
    select: { accessToken: true },
  });
  if (!order) return { error: dict.track.notFound };

  redirect(localePath(locale, `/order/${order.accessToken}`));
}
