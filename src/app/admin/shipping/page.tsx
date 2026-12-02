import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllShippingZones } from "@/lib/data/admin";
import { loadShippingSettings } from "@/lib/data/settings";
import { formatEGP } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { ShippingRateForm, ShippingZoneRow } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Shipping zones" };

export default async function ShippingZonesPage() {
  await requireAdmin();
  const [zones, settings] = await Promise.all([getAllShippingZones(), loadShippingSettings()]);
  const flatRate = settings.mode === "flat";

  return (
    <>
      <PageHeader
        title="Shipping zones"
        description="Choose a fixed delivery fee or a fee per governorate. Changes apply to checkout immediately; existing orders keep their fee."
      />

      <div className="mb-8">
        <ShippingRateForm initial={settings} />
      </div>

      {flatRate && (
        <p className="mb-4 rounded-xl bg-sand px-4 py-3 text-sm text-ink-soft">
          The fixed rate is on: every order pays {settings.flatFee === 0 ? "no shipping (free)" : formatEGP(settings.flatFee)}. The fees below
          are not used, but each governorate&apos;s delivery days and the <strong>Deliver</strong> switch still apply.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-160 text-sm">
          <thead className="border-b border-line bg-sand/50 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 text-start font-medium">Governorate</th>
              <th className="px-4 py-3 text-start font-medium" colSpan={4}>
                {flatRate ? "Fee (not used) · delivery days · availability" : "Fee · delivery days · availability"}
              </th>
            </tr>
          </thead>
          <tbody>
            {zones.map((zone) => (
              <ShippingZoneRow
                key={zone.id}
                feeInactive={flatRate}
                zone={{
                  id: zone.id,
                  governorateEn: zone.governorateEn,
                  governorateAr: zone.governorateAr,
                  shippingFee: zone.shippingFee,
                  estimatedDays: zone.estimatedDays,
                  isActive: zone.isActive,
                  orderCount: zone._count.orders,
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
