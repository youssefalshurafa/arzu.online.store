"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authSecretConfigured, logMissingAuthSecret, signIn } from "@/auth";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-guard";
import { findUsableInvite } from "@/lib/invites";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { loadDictionary } from "@/lib/i18n/dictionaries";

export type AcceptInviteState = { error?: string; fieldErrors?: Record<string, string> };

function readLocale(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "en");
  return isLocale(value) ? value : "en";
}

/** Marks the invitation used; false if someone else used/revoked it first. */
async function claimInvite(invites: typeof db.adminInvite, inviteId: string) {
  const claimed = await invites.updateMany({
    where: { id: inviteId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    data: { acceptedAt: new Date() },
  });
  return claimed.count === 1;
}

/** Signed-in user whose email matches the invitation becomes an admin. */
export async function acceptInvite(token: string, _prev: AcceptInviteState, formData: FormData): Promise<AcceptInviteState> {
  const dict = await loadDictionary(readLocale(formData));
  const user = await getSessionUser();
  const invite = await findUsableInvite(token);
  if (!invite) return { error: dict.invite.invalid };
  if (!user || user.email.toLowerCase() !== invite.email) return { error: dict.invite.invalid };

  const ok = await db.$transaction(async (tx) => {
    if (!(await claimInvite(tx.adminInvite, invite.id))) return false;
    if (user.role !== "SUPER_ADMIN") await tx.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
    return true;
  });
  if (!ok) return { error: dict.invite.invalid };
  redirect("/admin");
}

/** New person: creates their admin account from the invitation and signs them in. */
export async function acceptInviteWithNewAccount(
  token: string,
  _prev: AcceptInviteState,
  formData: FormData,
): Promise<AcceptInviteState> {
  const dict = await loadDictionary(readLocale(formData));
  if (!authSecretConfigured) {
    logMissingAuthSecret();
    return { error: dict.account.authNotConfigured };
  }
  const invite = await findUsableInvite(token);
  if (!invite) return { error: dict.invite.invalid };

  const parsed = z
    .object({
      name: z.string().trim().min(2, dict.validation.name).max(80),
      password: z.string().min(8, dict.validation.password).max(200),
      confirmPassword: z.string().max(200),
    })
    .refine((d) => d.password === d.confirmPassword, { message: dict.invite.passwordMismatch, path: ["confirmPassword"] })
    .safeParse({
      name: formData.get("name") ?? "",
      password: formData.get("password") ?? "",
      confirmPassword: formData.get("confirmPassword") ?? "",
    });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors };
  }

  if (await db.user.findUnique({ where: { email: invite.email }, select: { id: true } })) {
    return { error: dict.invite.signInToAccept };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await db.$transaction(async (tx) => {
    if (!(await claimInvite(tx.adminInvite, invite.id))) return false;
    await tx.user.create({ data: { email: invite.email, name: parsed.data.name, passwordHash, role: "ADMIN" } });
    return true;
  });
  if (!created) return { error: dict.invite.invalid };

  try {
    await signIn("credentials", { email: invite.email, password: parsed.data.password, redirectTo: "/admin" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?callbackUrl=/admin");
    throw error;
  }
  return {};
}
