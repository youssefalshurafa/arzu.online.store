import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getAllPages } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { PageHeader, tableClasses } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pages" };

export default async function AdminPagesPage({ searchParams }: PageProps<"/admin/pages">) {
  await requireAdmin();
  const [pages, params] = await Promise.all([getAllPages(), searchParams]);

  return (
    <>
      <PageHeader
        title="Pages"
        description="Information pages such as shipping, exchange policy or about us. Published pages can be linked from the footer."
        actions={
          <Link href="/admin/pages/new" className={buttonClasses("primary", "md")}>
            <Plus className="h-4 w-4" /> New page
          </Link>
        }
      />
      {params.deleted && <p className="mb-4 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">Page deleted.</p>}

      <div className={tableClasses.wrapper}>
        <table className={tableClasses.table}>
          <thead className={tableClasses.thead}>
            <tr>
              <th className={tableClasses.th}>Page</th>
              <th className={tableClasses.th}>Address</th>
              <th className={tableClasses.th}>Status</th>
              <th className={tableClasses.th}>Updated</th>
              <th className={tableClasses.th} />
            </tr>
          </thead>
          <tbody>
            {pages.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted">
                  No pages yet.
                </td>
              </tr>
            )}
            {pages.map((page) => (
              <tr key={page.id} className={cn(tableClasses.row, !page.isPublished && "opacity-60")}>
                <td className={tableClasses.td}>
                  <Link href={`/admin/pages/${page.id}`} className="font-medium hover:underline">
                    {page.titleEn}
                  </Link>
                  <p className="text-xs text-muted" dir="rtl">
                    {page.titleAr}
                  </p>
                </td>
                <td className={tableClasses.td}>
                  <span className="font-mono text-xs">/pages/{page.slug}</span>
                </td>
                <td className={tableClasses.td}>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs ring-1 ring-inset",
                      page.isPublished ? "bg-success/10 text-success ring-success/20" : "bg-sand text-muted ring-line",
                    )}
                  >
                    {page.isPublished ? "Published" : "Draft"}
                  </span>
                  {page.isPublished && page.showInFooter && <span className="ms-2 text-xs text-muted">in footer</span>}
                </td>
                <td className={tableClasses.td}>{formatDate(page.updatedAt, "en")}</td>
                <td className={`${tableClasses.td} text-end`}>
                  <div className="flex justify-end gap-1">
                    {page.isPublished && (
                      <a href={`/pages/${page.slug}`} target="_blank" rel="noreferrer" className={buttonClasses("ghost", "sm")} aria-label="View on store">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <Link href={`/admin/pages/${page.id}`} className={buttonClasses("ghost", "sm")}>
                      <Pencil className="h-4 w-4" /> Edit
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
