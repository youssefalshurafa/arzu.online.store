"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertSuperAdmin } from "@/lib/auth-guard";
import { sendEmail } from "@/lib/email";
import { createInviteToken, inviteExpiry, inviteMessage, inviteUrl } from "@/lib/invites";
import { isAdminRole } from "@/lib/roles";

export type InviteResult = {
  error?: string;
  /** Present after creating or renewing an invitation; shown once to the super admin. */
  invite?: { email: string; link: string; emailed: boolean; mailto: string };
  savedAt?: number;
};

function mailtoLink(email: string, subject: string, text: string) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

async function issueInvite(email: string, inviterId: string, inviterName: string | null): Promise<InviteResult> {
  const { token, tokenHash } = createInviteToken();

  // Only one live invitation per email: older links stop working.
  await db.adminInvite.updateMany({
    where: { email, acceptedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await db.adminInvite.create({ data: { email, tokenHash, invitedById: inviterId, expiresAt: inviteExpiry() } });

  const link = await inviteUrl(token);
  const message = inviteMessage(link, inviterName);
  const emailed = await sendEmail({ to: email, ...message });

  refresh();
  return { invite: { email, link, emailed, mailto: mailtoLink(email, message.subject, message.text) }, savedAt: Date.now() };
}

export async function inviteAdmin(_prev: InviteResult, formData: FormData): Promise<InviteResult> {
  const me = await assertSuperAdmin();
  const parsed = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Enter a valid email address." };
  const email = parsed.data;

  const existing = await db.user.findUnique({ where: { email }, select: { role: true } });
  if (existing && isAdminRole(existing.role)) return { error: `${email} is already an admin.` };

  return issueInvite(email, me.id, me.name);
}

/** Creates a fresh link for a pending invitation (the old link stops working). */
export async function renewInvite(inviteId: string): Promise<InviteResult> {
  const me = await assertSuperAdmin();
  const invite = await db.adminInvite.findUnique({ where: { id: inviteId }, select: { email: true, acceptedAt: true } });
  if (!invite || invite.acceptedAt) return { error: "This invitation no longer exists." };
  return issueInvite(invite.email, me.id, me.name);
}

export async function revokeInvite(inviteId: string) {
  await assertSuperAdmin();
  await db.adminInvite.updateMany({ where: { id: inviteId, acceptedAt: null }, data: { revokedAt: new Date() } });
  refresh();
}

export type RemoveAdminResult = { error?: string; removedAt?: number };

/** "Kick" an admin: they become a normal customer and lose dashboard access immediately. */
export async function removeAdmin(userId: string): Promise<RemoveAdminResult> {
  const me = await assertSuperAdmin();
  if (userId === me.id) return { error: "You can't remove yourself." };

  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) return { error: "User not found." };
  if (target.role === "SUPER_ADMIN") return { error: "Super admins can't be removed here." };
  if (target.role !== "ADMIN") return { error: "This user is not an admin." };

  await db.user.update({ where: { id: userId }, data: { role: "CUSTOMER" } });
  refresh();
  return { removedAt: Date.now() };
}
