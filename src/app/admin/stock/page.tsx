import type { Metadata } from "next";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth-guard";
import { getQuickStockProducts } from "@/lib/data/admin";
import { ADMIN_STOCK_VIEW_COOKIE, LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { PageHeader } from "@/components/admin/ui";
import { QuickStock } from "@/components/admin/quick-stock";

export const metadata: Metadata = { title: "Quick stock" };

export default async function QuickStockPage() {
  await requireAdmin();
  const products = await getQuickStockProducts();
  const view = (await cookies()).get(ADMIN_STOCK_VIEW_COOKIE)?.value === "grid" ? "grid" : "list";

  return (
    <>
      <PageHeader
        title="Quick stock"
        description="Sold something in the shop, on WhatsApp or wholesale? Find the model, tap the sizes and record it. New pieces arrived? Switch to Received."
      />
      <QuickStock products={products} lowStockThreshold={LOW_STOCK_THRESHOLD} initialView={view} />
    </>
  );
}
