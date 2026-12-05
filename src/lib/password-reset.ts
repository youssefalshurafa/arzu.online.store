import "server-only";
import { db } from "@/lib/db";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/interpolate";
import { publicSiteOrigin } from "@/lib/site-url";
import { createToken, hashToken } from "@/lib/tokens";
import { escapeHtml } from "@/lib/utils";

/** "Forgot password" links sent by email work for an hour. */
export const RESET_EMAIL_VALID_MINUTES = 60;
/** Links an admin creates (sent on WhatsApp) work for a day, as the customer may not see them right away. */
export const RESET_LINK_VALID_HOURS = 24;

/** At most this many links per account in the window, so nobody can flood someone's inbox. */
const MAX_RESETS_PER_WINDOW = 3;
const RATE_WINDOW_MINUTES = 15;

/** Creates a one-time reset link token for the user. Any older unused link stops working. */
export async function createPasswordReset(userId: string, validForMs: number): Promise<string> {
  const { token, tokenHash } = createToken();
  const now = new Date();
  await db.$transaction([
    db.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } }),
    db.passwordReset.create({ data: { userId, tokenHash, expiresAt: new Date(now.getTime() + validForMs) } }),
  ]);
  return token;
}

export async function tooManyResets(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - RATE_WINDOW_MINUTES * 60_000);
  return (await db.passwordReset.count({ where: { userId, createdAt: { gte: since } } })) >= MAX_RESETS_PER_WINDOW;
}

/** The reset for this token with its account, or null when unknown, used, replaced or expired. */
export async function findUsableReset(token: string) {
  if (!token || token.length > 100) return null;
  const reset = await db.passwordReset.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, expiresAt: true, usedAt: true, user: { select: { id: true, email: true, name: true, role: true } } },
  });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) return null;
  return reset;
}

/** Marks every unused link of the user as used (after the password changes). */
export async function expirePasswordResets(userId: string) {
  await db.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
}

export async function userHasPassword(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  return Boolean(user?.passwordHash);
}

/** Absolute link to the reset page, on the public site. */
export async function resetUrl(token: string, locale: Locale): Promise<string> {
  return `${await publicSiteOrigin()}${localePath(locale, `/reset-password/${token}`)}`;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** The "Forgot password" email, in the customer's language. */
export function resetEmail(link: string, name: string, dict: Dictionary, locale: Locale) {
  const p = dict.password;
  const hello = t(p.emailHello, { name: firstName(name) });
  const dir = locale === "ar" ? "rtl" : "ltr";
  const text = [hello, "", p.emailIntro, "", `${p.emailButton}: ${link}`, "", p.emailFooter].join("\n");
  const html = `<div dir="${dir}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1c1917">
<p>${escapeHtml(hello)}</p>
<p>${escapeHtml(p.emailIntro)}</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#1c1917;color:#fff;border-radius:999px;text-decoration:none">${escapeHtml(p.emailButton)}</a></p>
<p style="color:#78716c;font-size:13px">${escapeHtml(p.emailFooter)}</p>
</div>`;
  return { subject: p.emailSubject, text, html };
}

/** WhatsApp message an admin sends with a reset link (Arabic worded to suit any customer). */
export function resetLinkMessage(link: string, name: string, locale: Locale): string {
  const first = firstName(name);
  return locale === "ar"
    ? `أهلاً يا ${first} 🌸\nده لينك إنشاء كلمة مرور جديدة لحسابك في أرزو:\n${link}\n\nاللينك شغال مرة واحدة خلال ${RESET_LINK_VALID_HOURS} ساعة.`
    : `Hello ${first} 🌸\nHere is your link to set a new password for your ARZU account:\n${link}\n\nIt works once, within ${RESET_LINK_VALID_HOURS} hours.`;
}
