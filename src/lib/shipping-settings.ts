import { z } from "zod";

// Client-safe shipping-rate settings (stored as JSON in the SiteContent table under SHIPPING_SETTINGS_KEY).

export const SHIPPING_SETTINGS_KEY = "shipping";

export const shippingSettingsSchema = z.object({
  /** "flat": one fee for every governorate. "zone": each governorate's own fee. */
  mode: z.enum(["flat", "zone"]),
  flatFee: z.coerce.number().int().min(0).max(10_000),
});

export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;

export const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = { mode: "zone", flatFee: 60 };

/** The delivery fee charged for an order to a governorate with the given zone fee. */
export function shippingFeeFor(settings: ShippingSettings, zoneFee: number): number {
  return settings.mode === "flat" ? settings.flatFee : zoneFee;
}
