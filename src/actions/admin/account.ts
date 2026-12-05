"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { expirePasswordResets } from "@/lib/password-reset";

export type PasswordFormState = { error?: string; fieldErrors?: Record<string, string>; savedAt?: number };

const schema = z
  .object({
    currentPassword: z.string().max(200),
    newPassword: z.string().min(8, "Use at least 8 characters").max(200),
    confirmPassword: z.string().max(200),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

/** Lets any admin change their own password. */
export async function changePassword(_prev: PasswordFormState, formData: FormData): Promise<PasswordFormState> {
  const me = await assertAdmin();
  const parsed = schema.safeParse({
    currentPassword: formData.get("currentPassword") ?? "",
    newPassword: formData.get("newPassword") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors };
  }

  const user = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  if (user?.passwordHash && !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return { fieldErrors: { currentPassword: "Current password is incorrect" } };
  }

  await db.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) } });
  await expirePasswordResets(me.id);
  return { savedAt: Date.now() };
}
