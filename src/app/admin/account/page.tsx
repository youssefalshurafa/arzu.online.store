import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { emailEnabled } from "@/lib/email";
import { RESET_LINK_VALID_HOURS } from "@/lib/password-reset";
import { isSuperAdmin, ROLE_LABELS } from "@/lib/roles";
import { Card, PageHeader } from "@/components/admin/ui";
import { ChangePasswordForm } from "@/components/admin/admin-team";
import { ResetLinkForm } from "@/components/admin/reset-link-form";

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
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-semibold">Password reset link</h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            {emailEnabled()
              ? "Customers can reset their own password with “Forgot password?” on the sign-in page — we email them a link. "
              : "Customers who forget their password are asked to message you on WhatsApp with their account email. "}
            Enter that email to create a one-time link they can use to set a new password
            {isSuperAdmin(me.role) ? " (this also works for other admins)" : ""}.
          </p>
          <ResetLinkForm validHours={RESET_LINK_VALID_HOURS} />
        </Card>
      </div>
    </>
  );
}
