"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { authSecretConfigured, logMissingAuthSecret, signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { loadDictionary } from "@/lib/i18n/dictionaries";
import { registerSchema } from "@/lib/validation";

export type AuthFormState = { error?: string; fieldErrors?: Record<string, string> };

function readLocale(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "en");
  return isLocale(value) ? value : "en";
}

/** Only allow same-site relative redirects. */
function safeCallback(value: FormDataEntryValue | null, locale: Locale): string {
  const url = typeof value === "string" ? value : "";
  if (url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\")) return url;
  return localePath(locale, "/account");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = readLocale(formData);
  const dict = await loadDictionary(locale);
  if (!authSecretConfigured) {
    logMissingAuthSecret();
    return { error: dict.account.authNotConfigured };
  }
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: safeCallback(formData.get("callbackUrl"), locale),
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: dict.account.invalidCredentials };
    throw error;
  }
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = readLocale(formData);
  const dict = await loadDictionary(locale);
  if (!authSecretConfigured) {
    logMissingAuthSecret();
    return { error: dict.account.authNotConfigured };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) {
    const messages: Record<string, string> = dict.validation;
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      fieldErrors[field] ??= messages[issue.message] ?? dict.validation.required;
    }
    return { fieldErrors };
  }

  const existing = await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
  if (existing) return { fieldErrors: { email: dict.account.emailTaken } };

  await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
    },
  });

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeCallback(formData.get("callbackUrl"), locale),
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: dict.account.invalidCredentials };
    throw error;
  }
}

export async function googleSignInAction(formData: FormData) {
  const locale = readLocale(formData);
  await signIn("google", { redirectTo: safeCallback(formData.get("callbackUrl"), locale) });
}

export async function signOutAction(formData: FormData) {
  const locale = readLocale(formData);
  const next = formData.get("callbackUrl");
  const redirectTo = typeof next === "string" && next ? safeCallback(next, locale) : localePath(locale, "/");
  await signOut({ redirectTo });
}
