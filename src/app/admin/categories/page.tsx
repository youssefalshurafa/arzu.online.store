import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { CategoryForm } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await getAllCategories();
  // Only top-level categories can be parents (one level of subcategories).
  const sections = categories.filter((c) => !c.parentId).map((c) => ({ id: c.id, nameEn: c.nameEn }));

  return (
    <>
      <PageHeader
        title="Categories"
        description="Shown in the store navigation and filters. Choose a parent to make a subcategory (e.g. Kids → Boys, Girls): the parent's page then also lists its subcategories' products. The size guide decides which measurement chart customers see."
      />
      <div className="space-y-3">
        {categories.map((category) => (
          <div key={category.id} className={category.parentId ? "ms-6 border-s-2 border-line ps-4" : undefined}>
            <CategoryForm
              productCount={category._count.products}
              subcategoryCount={category._count.children}
              parents={sections.filter((s) => s.id !== category.id)}
              category={{
                id: category.id,
                nameEn: category.nameEn,
                nameAr: category.nameAr,
                slug: category.slug,
                sizeGuide: category.sizeGuide,
                sortOrder: category.sortOrder,
                parentId: category.parentId ?? "",
              }}
            />
          </div>
        ))}
      </div>
      <h2 className="mt-10 mb-3 text-base font-semibold">Add a category</h2>
      <CategoryForm parents={sections} />
    </>
  );
}
