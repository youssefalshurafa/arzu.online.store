import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { CategoryForm } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await getAllCategories();

  return (
    <>
      <PageHeader
        title="Categories"
        description="Shown in the store navigation and filters. The size guide decides which measurement chart customers see."
      />
      <div className="space-y-3">
        {categories.map((category) => (
          <CategoryForm
            key={category.id}
            productCount={category._count.products}
            category={{
              id: category.id,
              nameEn: category.nameEn,
              nameAr: category.nameAr,
              slug: category.slug,
              sizeGuide: category.sizeGuide,
              sortOrder: category.sortOrder,
            }}
          />
        ))}
      </div>
      <h2 className="mt-10 mb-3 text-base font-semibold">Add a category</h2>
      <CategoryForm />
    </>
  );
}
