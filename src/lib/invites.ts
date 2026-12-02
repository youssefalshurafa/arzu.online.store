import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

export const INVITE_VALID_DAYS = 7;

/** Random, unguessable token for the invitation link (only its hash is stored). */
export function createInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteExpiry(): Date {
  return new Date(Date.now() + INVITE_VALID_DAYS * 24 * 60 * 60 * 1000);
}

/** Absolute invitation URL for the current site (works locally and on Vercel). */
export async function inviteUrl(token: string): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
  return `${origin}/invite/${token}`;
}

/** A usable invitation for this token, or null when unknown, used, revoked or expired. */
export async function findUsableInvite(token: string) {
  if (!token || token.length > 100) return null;
  const invite = await db.adminInvite.findUnique({
    where: { tokenHash: hashInviteToken(token) },
    select: { id: true, email: true, expiresAt: true, acceptedAt: true, revokedAt: true, invitedBy: { select: { name: true } } },
  });
  if (!invite || invite.acceptedAt || invite.revokedAt || invite.expiresAt < new Date()) return null;
  return invite;
}

export async function accountExists(email: string): Promise<boolean> {
  return Boolean(await db.user.findUnique({ where: { email }, select: { id: true } }));
}

const escapeHtml =(value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

export function inviteMessage(link: string, inviterName: string | null) {
  const from = inviterName ? `${escapeHtml(inviterName)} has` : "You have been";
  const subject = "You're invited to manage the ARZU store";
  const text = [
    `${from} invited you to become an admin of the ARZU online store.`,
    "",
    `Accept the invitation here: ${link}`,
    "",
    `The link works for ${INVITE_VALID_DAYS} days and can only be used once. If you weren't expecting it, you can ignore this message.`,
  ].join("\n");
  const html = `<p>${from} invited you to become an admin of the <strong>ARZU</strong> online store.</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#1c1917;color:#fff;border-radius:999px;text-decoration:none">Accept invitation</a></p>
<p style="color:#78716c;font-size:13px">The link works for ${INVITE_VALID_DAYS} days and can only be used once. If you weren't expecting it, you can ignore this email.</p>`;
  return { subject, text, html };
}
