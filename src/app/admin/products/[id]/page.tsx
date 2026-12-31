import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminProduct, getAllCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Edit product" };

/** The products list this product was opened from (its page, filters and search), from ?back=. */
function productsListHref(back: unknown) {
  if (typeof back !== "string") return "/admin/products";
  const from = new URLSearchParams(back);
  const sp = new URLSearchParams();
  for (const key of ["q", "status", "view", "page"]) {
    const value = from.get(key);
    if (value) sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([getAdminProduct(id), getAllCategories()]);
  if (!product) notFound();

  return (
    <>
      <PageHeader
        title={`#${product.modelCode} · ${product.titleEn}`}
        description={
          <Link href={productsListHref(query.back)} className="hover:text-ink">
            ← Back to products
          </Link>
        }
        actions={
          <>
            {product.isActive && (
              <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className={buttonClasses("outline", "sm")}>
                <ExternalLink className="h-4 w-4" /> View in store
              </a>
            )}
            <DeleteProductButton productId={product.id} hasOrders={product._count.orderItems > 0} />
          </>
        }
      />
      {query.created && (
        <p className="mb-4 rounded-xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
          Product created.
        </p>
      )}
      <ProductForm
        key={product.id}
        categories={categories.map((c) => ({ id: c.id, nameEn: c.label }))}
        product={{
          id: product.id,
          modelCode: product.modelCode,
          titleEn: product.titleEn,
          titleAr: product.titleAr,
          slug: product.slug,
          descriptionEn: product.descriptionEn,
          descriptionAr: product.descriptionAr,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          categoryId: product.categoryId,
          images: product.images,
          isFeatured: product.isFeatured,
          isActive: product.isActive,
          variants: product.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, sku: v.sku, stock: v.stock, stockGroup: v.stockGroup })),
        }}
      />
    </>
  );
}
