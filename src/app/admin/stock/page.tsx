import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getQuickStockProducts } from "@/lib/data/admin";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { PageHeader } from "@/components/admin/ui";
import { QuickStock } from "@/components/admin/quick-stock";

export const metadata: Metadata = { title: "Quick stock" };

export default async function QuickStockPage() {
  await requireAdmin();
  const products = await getQuickStockProducts();

  return (
    <>
      <PageHeader
        title="Quick stock"
        description="Sold something in the shop, on WhatsApp or wholesale? Find the model, tap the sizes and record it. New pieces arrived? Switch to Received."
      />
      <QuickStock products={products} lowStockThreshold={LOW_STOCK_THRESHOLD} />
    </>
  );
}
