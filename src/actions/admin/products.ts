"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { TAGS } from "@/lib/data/tags";
import { productInputSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { sortSizes } from "@/lib/constants";
import { stockScope } from "@/lib/stock";
import { Prisma } from "@/generated/prisma/client";

export type ProductFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
  /** Variants as saved (with ids), so the edit form stays in sync with the database. */
  variants?: { id: string; size: string; color: string | null; sku: string; stock: number; stockGroup: string | null }[];
};

function parseJsonArray(value: FormDataEntryValue | null): unknown[] {
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildSku(modelCode: string, size: string, color: string | null) {
  const colorPart = color ? `-${slugify(color).toUpperCase().slice(0, 12)}` : "";
  return `ARZ-${modelCode}-${size.toUpperCase()}${colorPart}`;
}

function invalidateProduct(...slugs: (string | null | undefined)[]) {
  updateTag(TAGS.products);
  updateTag(TAGS.categories);
  for (const slug of new Set(slugs)) if (slug) updateTag(TAGS.product(slug));
}

export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await assertAdmin();

  const id = String(formData.get("id") ?? "") || null;
  const parsed = productInputSchema.safeParse({
    modelCode: formData.get("modelCode") ?? "",
    titleEn: formData.get("titleEn") ?? "",
    titleAr: formData.get("titleAr") ?? "",
    slug: formData.get("slug") ?? "",
    descriptionEn: formData.get("descriptionEn") ?? "",
    descriptionAr: formData.get("descriptionAr") ?? "",
    price: formData.get("price") ?? "",
    compareAtPrice: formData.get("compareAtPrice") ?? "",
    categoryId: formData.get("categoryId") ?? "",
    images: parseJsonArray(formData.get("images")).filter((v) => typeof v === "string" && v.trim() !== ""),
    isFeatured: formData.get("isFeatured") === "on",
    isActive: formData.get("isActive") === "on",
    variants: parseJsonArray(formData.get("variants")),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const input = parsed.data;
  const slug = slugify(input.slug || `${input.titleEn}-${input.modelCode}`);
  if (!slug) return { fieldErrors: { slug: "Slug could not be generated from the title" } };

  // Linked sizes: a group needs at least two sizes, and every size in it gets the same
  // count (the lowest one sent, so a mismatch can never create stock).
  const groups = new Map<string, { sizes: number; stock: number }>();
  for (const v of input.variants) {
    if (!v.stockGroup) continue;
    const group = groups.get(v.stockGroup);
    groups.set(v.stockGroup, { sizes: (group?.sizes ?? 0) + 1, stock: Math.min(group?.stock ?? v.stock, v.stock) });
  }
  const variants = input.variants.map((v) => {
    const group = v.stockGroup ? groups.get(v.stockGroup) : undefined;
    const linked = group && group.sizes >= 2;
    return {
      ...v,
      stockGroup: linked ? v.stockGroup : null,
      stock: linked ? group.stock : v.stock,
      sku: (v.sku || buildSku(input.modelCode, v.size, v.color)).toUpperCase(),
    };
  });

  const [modelTaken, slugTaken, skuTaken] = await Promise.all([
    db.product.findFirst({ where: { modelCode: input.modelCode, ...(id ? { NOT: { id } } : {}) }, select: { id: true } }),
    db.product.findFirst({ where: { slug, ...(id ? { NOT: { id } } : {}) }, select: { id: true } }),
    db.productVariant.findFirst({
      where: { sku: { in: variants.map((v) => v.sku) }, ...(id ? { NOT: { productId: id } } : {}) },
      select: { sku: true },
    }),
  ]);
  if (modelTaken) return { fieldErrors: { modelCode: "Another product already uses this model code" } };
  if (slugTaken) return { fieldErrors: { slug: "Another product already uses this URL slug" } };
  if (skuTaken) return { fieldErrors: { variants: `SKU ${skuTaken.sku} is already used by another product` } };

  const data = {
    modelCode: input.modelCode,
    titleEn: input.titleEn,
    titleAr: input.titleAr,
    slug,
    descriptionEn: input.descriptionEn,
    descriptionAr: input.descriptionAr,
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    images: input.images,
    isFeatured: input.isFeatured,
    isActive: input.isActive,
    categoryId: input.categoryId,
  };

  let previousSlug: string | null = null;
  let createdId: string | null = null;

  try {
    if (!id) {
      const created = await db.product.create({
        data: {
          ...data,
          variants: { create: variants.map(({ size, color, sku, stock, stockGroup }) => ({ size, color, sku, stock, stockGroup })) },
        },
        select: { id: true },
      });
      createdId = created.id;
    } else {
      await db.$transaction(async (tx) => {
        const existing = await tx.product.findUnique({
          where: { id },
          select: { slug: true, variants: { select: { id: true } } },
        });
        if (!existing) throw new Error("Product not found");
        previousSlug = existing.slug;

        const keepIds = new Set(variants.filter((v) => v.id).map((v) => v.id!));
        const removeIds = existing.variants.map((v) => v.id).filter((vid) => !keepIds.has(vid));

        // Delete removed sizes first so their size/SKU can be reused by new rows.
        if (removeIds.length) await tx.productVariant.deleteMany({ where: { id: { in: removeIds }, productId: id } });

        await tx.product.update({ where: { id }, data });

        for (const variant of variants) {
          const values = { size: variant.size, color: variant.color, sku: variant.sku, stock: variant.stock, stockGroup: variant.stockGroup };
          if (variant.id && existing.variants.some((v) => v.id === variant.id)) {
            await tx.productVariant.update({ where: { id: variant.id }, data: values });
          } else {
            await tx.productVariant.create({ data: { ...values, productId: id } });
          }
        }
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "A size/colour combination or SKU is duplicated. Each must be unique." };
    }
    console.error("saveProduct failed", error);
    return { error: "Could not save the product. Please try again." };
  }

  invalidateProduct(previousSlug, slug);

  if (createdId) redirect(`/admin/products/${createdId}?created=1`);

  const saved = await db.productVariant.findMany({
    where: { productId: id! },
    select: { id: true, size: true, color: true, sku: true, stock: true, stockGroup: true },
  });
  return { savedAt: Date.now(), variants: sortSizes(saved) };
}

export async function toggleProductActive(productId: string) {
  await assertAdmin();
  const product = await db.product.findUnique({ where: { id: productId }, select: { isActive: true, slug: true } });
  if (!product) return;
  await db.product.update({ where: { id: productId }, data: { isActive: !product.isActive } });
  invalidateProduct(product.slug);
}

export async function toggleProductFeatured(productId: string) {
  await assertAdmin();
  const product = await db.product.findUnique({ where: { id: productId }, select: { isFeatured: true, slug: true } });
  if (!product) return;
  await db.product.update({ where: { id: productId }, data: { isFeatured: !product.isFeatured } });
  invalidateProduct(product.slug);
}

export async function deleteProduct(productId: string) {
  await assertAdmin();
  const product = await db.product.findUnique({ where: { id: productId }, select: { slug: true } });
  if (!product) redirect("/admin/products");
  // Order items keep their snapshot (title, model code, size, price) and the product link is nulled.
  await db.product.delete({ where: { id: productId } });
  invalidateProduct(product.slug);
  redirect("/admin/products?deleted=1");
}

export type StockFormState = { error?: string; savedAt?: number };

export async function updateVariantStock(variantId: string, _prev: StockFormState, formData: FormData): Promise<StockFormState> {
  await assertAdmin();
  const stock = Number(formData.get("stock"));
  if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) return { error: "Enter a whole number ≥ 0" };

  const variant = await db.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, productId: true, stockGroup: true, product: { select: { slug: true } } },
  });
  if (!variant) return { error: "This size no longer exists" };
  // Linked sizes share one count: set it on every size of the group in one statement.
  await db.productVariant.updateMany({ where: stockScope(variant), data: { stock } });
  invalidateProduct(variant.product.slug);
  refresh();
  return { savedAt: Date.now() };
}
