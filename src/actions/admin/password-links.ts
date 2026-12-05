"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";
import { createPasswordReset, resetLinkMessage, resetUrl, RESET_LINK_VALID_HOURS } from "@/lib/password-reset";
import { isAdminRole, isSuperAdmin } from "@/lib/roles";
import { toInternationalPhone } from "@/lib/validation";
import { whatsAppLink } from "@/lib/whatsapp";

export type ResetLinkResult = {
  error?: string;
  /** Shown once to the admin, with ways to send it. */
  reset?: { email: string; name: string; link: string; whatsapp: string; hasPhone: boolean; mailto: string };
  savedAt?: number;
};

/**
 * For a customer (or admin) who forgot their password and asked on WhatsApp: creates a
 * one-time link to set a new one. Only a super admin can do this for another admin.
 */
export async function createResetLink(_prev: ResetLinkResult, formData: FormData): Promise<ResetLinkResult> {
  const me = await assertAdmin();
  const parsed = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Enter a valid email address." };
  const email = parsed.data;

  const user = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      phone: true,
      role: true,
      orders: { orderBy: { createdAt: "desc" }, take: 1, select: { locale: true, customerPhone: true } },
    },
  });
  if (!user) return { error: `No account uses ${email}. Customers who checked out as guests don't have an account or password.` };
  if (isAdminRole(user.role) && user.id !== me.id && !isSuperAdmin(me.role)) {
    return { error: "Only a super admin can create a reset link for another admin." };
  }

  // Message and page in the language of their last order (English if they have none).
  const locale = user.orders[0]?.locale === "ar" ? "ar" : "en";
  const token = await createPasswordReset(user.id, RESET_LINK_VALID_HOURS * 60 * 60 * 1000);
  const link = await resetUrl(token, locale);
  const message = resetLinkMessage(link, user.name, locale);
  const phone = user.phone || user.orders[0]?.customerPhone || "";
  const subject = locale === "ar" ? "كلمة مرور جديدة لحسابك في أرزو" : "Set a new password for your ARZU account";

  return {
    reset: {
      email,
      name: user.name,
      link,
      // Without a known number WhatsApp opens and asks who to send it to.
      whatsapp: whatsAppLink(message, phone ? toInternationalPhone(phone) : ""),
      hasPhone: Boolean(phone),
      mailto: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
    },
    savedAt: Date.now(),
  };
}
