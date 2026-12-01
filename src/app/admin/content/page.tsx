import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { loadSiteContent } from "@/lib/content/queries";
import { PageHeader } from "@/components/admin/ui";
import { AnnouncementForm, FooterForm, HeroForm, HighlightsForm, SeoForm } from "@/components/admin/content-forms";

export const metadata: Metadata = { title: "Site content" };

export default async function SiteContentPage() {
  await requireAdmin();
  const content = await loadSiteContent();

  return (
    <>
      <PageHeader
        title="Site content"
        description={
          <>
            Edit the texts and images customers see, in English and Arabic. Each section saves separately and goes live immediately.
            Information pages (shipping, exchange…) are under{" "}
            <Link href="/admin/pages" className="underline underline-offset-2 hover:text-ink">
              Pages
            </Link>
            .
          </>
        }
      />
      <div className="space-y-6">
        <AnnouncementForm initial={content.announcement} />
        <HeroForm initial={content.hero} />
        <HighlightsForm initial={content.highlights} />
        <FooterForm initial={content.footer} />
        <SeoForm initial={content.seo} />
      </div>
    </>
  );
}
