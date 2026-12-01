import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getAllCategories();

  return (
    <>
      <PageHeader
        title="New product"
        description={
          <Link href="/admin/products" className="hover:text-ink">
            ← Back to products
          </Link>
        }
      />
      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
          Create a category first in <Link href="/admin/categories" className="underline">Categories</Link>.
        </p>
      ) : (
        <ProductForm categories={categories.map((c) => ({ id: c.id, nameEn: c.nameEn }))} />
      )}
    </>
  );
}
