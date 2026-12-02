import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { TAGS } from "./tags";
import {
  DEFAULT_SHIPPING_SETTINGS,
  SHIPPING_SETTINGS_KEY,
  shippingSettingsSchema,
  type ShippingSettings,
} from "@/lib/shipping-settings";

/** Fresh read — used when placing an order and in the admin editor. */
export async function loadShippingSettings(): Promise<ShippingSettings> {
  const row = await db.siteContent.findUnique({ where: { key: SHIPPING_SETTINGS_KEY }, select: { data: true } });
  const parsed = shippingSettingsSchema.safeParse(row?.data);
  return parsed.success ? parsed.data : DEFAULT_SHIPPING_SETTINGS;
}

/** Cached read for the storefront; invalidated together with the shipping zones. */
export async function getShippingSettings(): Promise<ShippingSettings> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.shippingZones);
  return loadShippingSettings();
}
