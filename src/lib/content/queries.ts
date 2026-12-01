import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { TAGS } from "@/lib/data/tags";
import { CONTENT_KEYS, contentSchemas, type ContentKey, type SiteContent } from "./schema";
import { defaultSiteContent } from "./defaults";

/**
 * All editable storefront content. Each stored section is validated; a missing or
 * invalid section falls back to the built-in default, so the site always renders.
 */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.siteContent);
  return loadSiteContent();
}

/** Uncached read, for the admin editor. */
export async function loadSiteContent(): Promise<SiteContent> {
  const rows = await db.siteContent.findMany();
  const content: SiteContent = structuredClone(defaultSiteContent);

  for (const row of rows) {
    if (!CONTENT_KEYS.includes(row.key as ContentKey)) continue;
    const key = row.key as ContentKey;
    const parsed = contentSchemas[key].safeParse(row.data);
    if (parsed.success) (content as Record<ContentKey, unknown>)[key] = parsed.data;
  }
  return content;
}

export type FooterPageLink = { slug: string; titleEn: string; titleAr: string };

export async function getFooterPages(): Promise<FooterPageLink[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages);

  return db.page.findMany({
    where: { isPublished: true, showInFooter: true },
    orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
    select: { slug: true, titleEn: true, titleAr: true },
  });
}

export async function getPublishedPage(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages, TAGS.page(slug));

  return db.page.findFirst({
    where: { slug, isPublished: true },
    select: { slug: true, titleEn: true, titleAr: true, bodyEn: true, bodyAr: true, updatedAt: true },
  });
}
