"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authSecretConfigured, logMissingAuthSecret, signIn } from "@/auth";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-guard";
import { emailEnabled, sendEmail } from "@/lib/email";
import { localeFromForm, localePath } from "@/lib/i18n/config";
import { loadDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import {
  createPasswordReset,
  expirePasswordResets,
  findUsableReset,
  resetEmail,
  resetUrl,
  RESET_EMAIL_VALID_MINUTES,
  tooManyResets,
} from "@/lib/password-reset";
import { isAdminRole } from "@/lib/roles";

export type ForgotPasswordState = { sentTo?: string; error?: string };
export type PasswordFormState = { error?: string; fieldErrors?: Record<string, string>; savedAt?: number };

// Error messages are keys, turned into the visitor's language by fieldErrors().
const passwordSchema = z
  .object({
    currentPassword: z.string().max(200).optional(),
    newPassword: z.string().min(8, "password").max(200, "password"),
    confirmPassword: z.string().max(200),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "mismatch", path: ["confirmPassword"] });

function parsePasswords(formData: FormData, dict: Dictionary) {
  const parsed = passwordSchema.safeParse({
    currentPassword: formData.get("currentPassword") ?? undefined,
    newPassword: formData.get("newPassword") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  if (parsed.success) return { data: parsed.data, fieldErrors: undefined };

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const message =
      issue.message === "mismatch" ? dict.password.mismatch : issue.message === "password" ? dict.validation.password : dict.validation.required;
    fieldErrors[String(issue.path[0])] ??= message;
  }
  return { data: undefined, fieldErrors };
}

/**
 * "Forgot password": emails the account a one-time link. Answers the same whether or
 * not the account exists, so the form can't be used to find out who has an account.
 */
export async function requestPasswordReset(_prev: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const locale = localeFromForm(formData);
  const dict = await loadDictionary(locale);
  const parsed = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: dict.validation.email };
  const email = parsed.data;

  if (emailEnabled()) {
    const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true } });
    if (user && !(await tooManyResets(user.id))) {
      const token = await createPasswordReset(user.id, RESET_EMAIL_VALID_MINUTES * 60_000);
      await sendEmail({ to: email, ...resetEmail(await resetUrl(token, locale), user.name, dict, locale) });
    }
  }
  return { sentTo: email };
}

/** Sets a new password from a reset link, then signs the person in. */
export async function resetPassword(token: string, _prev: PasswordFormState, formData: FormData): Promise<PasswordFormState> {
  const locale = localeFromForm(formData);
  const dict = await loadDictionary(locale);
  if (!authSecretConfigured) {
    logMissingAuthSecret();
    return { error: dict.account.authNotConfigured };
  }

  const parsed = parsePasswords(formData, dict);
  if (!parsed.data) return { fieldErrors: parsed.fieldErrors };

  const reset = await findUsableReset(token);
  if (!reset) return { error: dict.password.invalidLink };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  const now = new Date();
  const changed = await db.$transaction(async (tx) => {
    // Claim the link first, so two submits can't both use it.
    const claimed = await tx.passwordReset.updateMany({
      where: { id: reset.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return false;
    await tx.passwordReset.updateMany({ where: { userId: reset.user.id, usedAt: null }, data: { usedAt: now } });
    await tx.user.update({ where: { id: reset.user.id }, data: { passwordHash } });
    return true;
  });
  if (!changed) return { error: dict.password.invalidLink };

  try {
    await signIn("credentials", {
      email: reset.user.email,
      password: parsed.data.newPassword,
      redirectTo: isAdminRole(reset.user.role) ? "/admin" : localePath(locale, "/account"),
    });
    return {};
  } catch (error) {
    // The password is saved; if signing in fails for any reason, let them sign in by hand.
    if (error instanceof AuthError) redirect(localePath(locale, "/login"));
    throw error;
  }
}

/** Lets a signed-in customer change their password, or set one if they only use Google. */
export async function changeMyPassword(_prev: PasswordFormState, formData: FormData): Promise<PasswordFormState> {
  const locale = localeFromForm(formData);
  const dict = await loadDictionary(locale);
  const me = await getSessionUser();
  if (!me) redirect(`${localePath(locale, "/login")}?callbackUrl=${encodeURIComponent(localePath(locale, "/account"))}`);

  const parsed = parsePasswords(formData, dict);
  if (!parsed.data) return { fieldErrors: parsed.fieldErrors };

  const user = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  if (user?.passwordHash && !(await bcrypt.compare(parsed.data.currentPassword ?? "", user.passwordHash))) {
    return { fieldErrors: { currentPassword: dict.password.currentWrong } };
  }

  await db.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) } });
  await expirePasswordResets(me.id);
  refresh(); // a Google-only customer now has a password: show the "change" form
  return { savedAt: Date.now() };
}
