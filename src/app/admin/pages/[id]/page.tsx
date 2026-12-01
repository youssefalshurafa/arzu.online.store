import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getPageById } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { PageForm } from "@/components/admin/page-form";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPagePage({ params, searchParams }: PageProps<"/admin/pages/[id]">) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = await getPageById(id);
  if (!page) notFound();

  return (
    <>
      <PageHeader
        title={page.titleEn}
        description={
          <Link href="/admin/pages" className="hover:text-ink">
            ← Back to pages
          </Link>
        }
        actions={
          page.isPublished ? (
            <a href={`/pages/${page.slug}`} target="_blank" rel="noreferrer" className={buttonClasses("outline", "sm")}>
              <ExternalLink className="h-4 w-4" /> View on store
            </a>
          ) : undefined
        }
      />
      {query.created && <p className="mb-4 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">Page created.</p>}
      <PageForm
        key={page.id}
        page={{
          id: page.id,
          slug: page.slug,
          titleEn: page.titleEn,
          titleAr: page.titleAr,
          bodyEn: page.bodyEn,
          bodyAr: page.bodyAr,
          isPublished: page.isPublished,
          showInFooter: page.showInFooter,
          sortOrder: page.sortOrder,
        }}
      />
    </>
  );
}
