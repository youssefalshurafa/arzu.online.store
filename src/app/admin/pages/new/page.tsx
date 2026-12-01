import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { PageHeader } from "@/components/admin/ui";
import { PageForm } from "@/components/admin/page-form";

export const metadata: Metadata = { title: "New page" };

export default async function NewPagePage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        title="New page"
        description={
          <Link href="/admin/pages" className="hover:text-ink">
            ← Back to pages
          </Link>
        }
      />
      <PageForm />
    </>
  );
}
