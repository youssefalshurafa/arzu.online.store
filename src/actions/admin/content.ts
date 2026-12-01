"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { TAGS } from "@/lib/data/tags";
import { CONTENT_KEYS, contentSchemas, pageSchema, type ContentKey } from "@/lib/content/schema";
import { slugify } from "@/lib/utils";
import { Prisma } from "@/generated/prisma/client";

export type ContentFormState = { error?: string; fieldErrors?: Record<string, string>; savedAt?: number };

/** Field errors keyed by dotted path, e.g. "title.ar" or "items.1.text.en". */
function collectErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) fieldErrors[issue.path.map(String).join(".")] ??= issue.message;
  return fieldErrors;
}

export async function saveContentSection(key: ContentKey, _prev: ContentFormState, formData: FormData): Promise<ContentFormState> {
  await assertAdmin();
  if (!CONTENT_KEYS.includes(key)) return { error: "Unknown section" };

  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { error: "Could not read the form. Please try again." };
  }

  const parsed = contentSchemas[key].safeParse(payload);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: collectErrors(parsed.error.issues) };
  }

  const data = parsed.data as Prisma.InputJsonValue;
  await db.siteContent.upsert({ where: { key }, create: { key, data }, update: { data } });

  updateTag(TAGS.siteContent);
  refresh();
  return { savedAt: Date.now() };
}

export async function savePage(_prev: ContentFormState, formData: FormData): Promise<ContentFormState> {
  await assertAdmin();

  const parsed = pageSchema.safeParse({
    id: String(formData.get("id") ?? "") || undefined,
    slug: formData.get("slug") ?? "",
    titleEn: formData.get("titleEn") ?? "",
    titleAr: formData.get("titleAr") ?? "",
    bodyEn: formData.get("bodyEn") ?? "",
    bodyAr: formData.get("bodyAr") ?? "",
    isPublished: formData.get("isPublished") === "on",
    showInFooter: formData.get("showInFooter") === "on",
    sortOrder: formData.get("sortOrder") ?? 0,
  });
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: collectErrors(parsed.error.issues) };
  }

  const { id, ...rest } = parsed.data;
  const slug = slugify(rest.slug || rest.titleEn);
  if (!slug) return { fieldErrors: { slug: "Enter a URL slug using English letters or numbers" } };

  let previousSlug: string | null = null;
  let createdId: string | null = null;
  try {
    if (id) {
      const existing = await db.page.findUnique({ where: { id }, select: { slug: true } });
      if (!existing) return { error: "Page not found" };
      previousSlug = existing.slug;
      await db.page.update({ where: { id }, data: { ...rest, slug } });
    } else {
      const created = await db.page.create({ data: { ...rest, slug }, select: { id: true } });
      createdId = created.id;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { slug: "Another page already uses this slug" } };
    }
    console.error("savePage failed", error);
    return { error: "Could not save the page. Please try again." };
  }

  updateTag(TAGS.pages);
  updateTag(TAGS.page(slug));
  if (previousSlug && previousSlug !== slug) updateTag(TAGS.page(previousSlug));

  if (createdId) redirect(`/admin/pages/${createdId}?created=1`);
  refresh();
  return { savedAt: Date.now() };
}

export async function deletePage(pageId: string) {
  await assertAdmin();
  const page = await db.page.findUnique({ where: { id: pageId }, select: { slug: true } });
  if (page) {
    await db.page.delete({ where: { id: pageId } });
    updateTag(TAGS.pages);
    updateTag(TAGS.page(page.slug));
  }
  redirect("/admin/pages?deleted=1");
}
