import type { Metadata } from "next";
import { Crown } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth-guard";
import { getAdmins, getPendingInvites } from "@/lib/data/admin";
import { emailEnabled } from "@/lib/email";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";
import { Card, PageHeader, tableClasses } from "@/components/admin/ui";
import { InviteAdminForm, PendingInviteActions, RemoveAdminButton } from "@/components/admin/admin-team";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admins" };

export default async function AdminsPage() {
  const me = await requireSuperAdmin();
  const [admins, invites] = await Promise.all([getAdmins(), getPendingInvites()]);
  const autoEmail = emailEnabled();

  return (
    <>
      <PageHeader title="Admins" description="Invite people to help run the store, and remove their access when needed. Only super admins can see this page." />

      <Card className="mb-8 p-5">
        <h2 className="font-semibold">Invite an admin</h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          {autoEmail
            ? "We email them a personal link. They open it to create their admin account (or sign in) and get access."
            : "You get a personal link to send them by email or WhatsApp. They open it to create their admin account (or sign in) and get access."}
        </p>
        <InviteAdminForm />
      </Card>

      <h2 className="mb-3 text-base font-semibold">Current admins</h2>
      <div className={tableClasses.wrapper}>
        <table className={tableClasses.table}>
          <thead className={tableClasses.thead}>
            <tr>
              <th className={tableClasses.th}>Name</th>
              <th className={tableClasses.th}>Email</th>
              <th className={tableClasses.th}>Role</th>
              <th className={tableClasses.th}>Since</th>
              <th className={tableClasses.th} />
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id} className={tableClasses.row}>
                <td className={tableClasses.td}>
                  <span className="font-medium">{admin.name}</span>
                  {admin.id === me.id && <span className="ms-2 text-xs text-muted">(you)</span>}
                </td>
                <td className={tableClasses.td}>{admin.email}</td>
                <td className={tableClasses.td}>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ring-1 ring-inset",
                      admin.role === "SUPER_ADMIN" ? "bg-rose-soft text-rose-dark ring-rose/30" : "bg-sand text-ink-soft ring-line",
                    )}
                  >
                    {admin.role === "SUPER_ADMIN" && <Crown className="h-3 w-3" />}
                    {ROLE_LABELS[admin.role]}
                  </span>
                </td>
                <td className={tableClasses.td}>{formatDate(admin.createdAt, "en")}</td>
                <td className={`${tableClasses.td} text-end`}>
                  {admin.role === "ADMIN" && admin.id !== me.id && <RemoveAdminButton userId={admin.id} label={admin.email} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 mb-3 text-base font-semibold">Pending invitations</h2>
      {invites.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted">No pending invitations.</Card>
      ) : (
        <div className={tableClasses.wrapper}>
          <table className={tableClasses.table}>
            <thead className={tableClasses.thead}>
              <tr>
                <th className={tableClasses.th}>Email</th>
                <th className={tableClasses.th}>Invited by</th>
                <th className={tableClasses.th}>Expires</th>
                <th className={tableClasses.th} />
              </tr>
            </thead>
            <tbody>
              {invites.map((invite) => (
                <tr key={invite.id} className={tableClasses.row}>
                  <td className={tableClasses.td}>{invite.email}</td>
                  <td className={tableClasses.td}>{invite.invitedBy?.name ?? invite.invitedBy?.email ?? "—"}</td>
                  <td className={tableClasses.td}>{formatDate(invite.expiresAt, "en", true)}</td>
                  <td className={`${tableClasses.td} w-1/2`}>
                    <PendingInviteActions inviteId={invite.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
