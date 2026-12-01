import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllShippingZones } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { ShippingZoneRow } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Shipping zones" };

export default async function ShippingZonesPage() {
  await requireAdmin();
  const zones = await getAllShippingZones();

  return (
    <>
      <PageHeader
        title="Shipping zones"
        description="Delivery fee (EGP) and estimated days per governorate. Changes apply to checkout immediately; existing orders keep their fee."
      />
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-160 text-sm">
          <thead className="border-b border-line bg-sand/50 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 text-start font-medium">Governorate</th>
              <th className="px-4 py-3 text-start font-medium" colSpan={4}>
                Fee · delivery days · availability
              </th>
            </tr>
          </thead>
          <tbody>
            {zones.map((zone) => (
              <ShippingZoneRow
                key={zone.id}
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
