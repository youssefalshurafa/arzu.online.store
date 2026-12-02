import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { ROLE_LABELS } from "@/lib/roles";
import { Card, PageHeader } from "@/components/admin/ui";
import { ChangePasswordForm } from "@/components/admin/admin-team";

export const metadata: Metadata = { title: "My account" };

export default async function AdminAccountPage() {
  const me = await requireAdmin();

  return (
    <>
      <PageHeader title="My account" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold">Profile</h2>
          <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Name</dt>
            <dd>{me.name ?? "—"}</dd>
            <dt className="text-muted">Email</dt>
            <dd>{me.email}</dd>
            <dt className="text-muted">Role</dt>
            <dd>{ROLE_LABELS[me.role]}</dd>
          </dl>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Change password</h2>
          <ChangePasswordForm />
        </Card>
      </div>
    </>
  );
}
