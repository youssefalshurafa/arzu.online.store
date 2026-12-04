"use server";

import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { TAGS } from "@/lib/data/tags";
import { categorySchema, shippingZoneSchema } from "@/lib/validation";
import { SHIPPING_SETTINGS_KEY, shippingSettingsSchema } from "@/lib/shipping-settings";
import { slugify } from "@/lib/utils";
import { Prisma } from "@/generated/prisma/client";

export type SimpleFormState = { error?: string; fieldErrors?: Record<string, string>; savedAt?: number };

// ─── Shipping zones ──────────────────────────────────────────────────────────

export async function updateShippingZone(_prev: SimpleFormState, formData: FormData): Promise<SimpleFormState> {
  await assertAdmin();
  const parsed = shippingZoneSchema.safeParse({
    id: formData.get("id"),
    shippingFee: formData.get("shippingFee"),
    estimatedDays: formData.get("estimatedDays"),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { error: "Fee must be a whole number ≥ 0 and delivery days are required." };

  const { id, ...data } = parsed.data;
  await db.shippingZone.update({ where: { id }, data });
  updateTag(TAGS.shippingZones);
  refresh();
  return { savedAt: Date.now() };
}

/** Fixed rate for all governorates, or each governorate's own fee. */
export async function saveShippingSettings(_prev: SimpleFormState, formData: FormData): Promise<SimpleFormState> {
  await assertAdmin();
  const parsed = shippingSettingsSchema.safeParse({
    mode: formData.get("mode"),
    flatFee: formData.get("flatFee") || 0,
  });
  if (!parsed.success) return { error: "Choose a shipping rate and enter a fixed fee between 0 and 10,000 EGP." };

  const data = parsed.data as Prisma.InputJsonValue;
  await db.siteContent.upsert({
    where: { key: SHIPPING_SETTINGS_KEY },
    create: { key: SHIPPING_SETTINGS_KEY, data },
    update: { data },
  });
  updateTag(TAGS.shippingZones);
  refresh();
  return { savedAt: Date.now() };
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function saveCategory(_prev: SimpleFormState, formData: FormData): Promise<SimpleFormState> {
  await assertAdmin();
  const parsed = categorySchema.safeParse({
    id: String(formData.get("id") ?? "") || undefined,
    nameEn: formData.get("nameEn") ?? "",
    nameAr: formData.get("nameAr") ?? "",
    slug: formData.get("slug") ?? "",
    sizeGuide: formData.get("sizeGuide") ?? "WOMEN_PLUS",
    sortOrder: formData.get("sortOrder") ?? 0,
    parentId: String(formData.get("parentId") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { id, ...rest } = parsed.data;
  const data = { ...rest, slug: slugify(rest.slug || rest.nameEn) };

  // One level of subcategories: the parent must be a top-level category, and a category
  // that has subcategories of its own stays top-level.
  if (data.parentId) {
    const parent = await db.category.findUnique({ where: { id: data.parentId }, select: { id: true, parentId: true } });
    if (!parent || parent.id === id) return { fieldErrors: { parentId: "Choose another parent category" } };
    if (parent.parentId) return { fieldErrors: { parentId: "A subcategory can't have subcategories of its own" } };
    if (id && (await db.category.count({ where: { parentId: id } })) > 0) {
      return { fieldErrors: { parentId: "This category has subcategories, so it must stay top-level" } };
    }
  }

  try {
    if (id) await db.category.update({ where: { id }, data });
    else await db.category.create({ data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { slug: "This slug is already used by another category" } };
    }
    console.error("saveCategory failed", error);
    return { error: "Could not save the category." };
  }

  updateTag(TAGS.categories);
  updateTag(TAGS.products);
  refresh();
  return { savedAt: Date.now() };
}

export async function deleteCategory(categoryId: string): Promise<SimpleFormState> {
  await assertAdmin();
  const count = await db.product.count({ where: { categoryId } });
  if (count > 0) return { error: `Move or delete its ${count} product(s) first.` };
  const subcategories = await db.category.count({ where: { parentId: categoryId } });
  if (subcategories > 0) return { error: `Move or delete its ${subcategories} subcategory(ies) first.` };
  await db.category.delete({ where: { id: categoryId } });
  updateTag(TAGS.categories);
  refresh();
  return { savedAt: Date.now() };
}
