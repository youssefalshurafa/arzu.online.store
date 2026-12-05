import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { KeyRound } from "lucide-react";
import { findUsableReset } from "@/lib/password-reset";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { ResetPasswordForm } from "@/components/store/password-forms";
import { buttonClasses } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";

// The token in the URL is a secret: keep it out of search engines and other sites' referrer logs.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: PageProps<"/[lang]/reset-password/[token]">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-md py-14">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
          <KeyRound className="h-5 w-5" />
        </span>
        <h1 className="font-display text-3xl font-medium">{dict.password.resetTitle}</h1>
      </div>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-sand" />}>
          <ResetContent params={params} locale={locale} dict={dict} />
        </Suspense>
      </div>
    </div>
  );
}

async function ResetContent({ params, locale, dict }: { params: Promise<{ token: string }>; locale: Locale; dict: Dictionary }) {
  await connection(); // "is this link still valid?" must be checked on every visit
  const { token } = await params;
  const reset = await findUsableReset(token);

  if (!reset) {
    return (
      <div className="space-y-5 text-center">
        <p className="text-sm text-ink-soft">{dict.password.invalidLink}</p>
        <Link href={localePath(locale, "/forgot-password")} className={buttonClasses("outline")}>
          {dict.password.requestNew}
        </Link>
      </div>
    );
  }

  const [before, after = ""] = dict.password.resetFor.split("{email}");
  return (
    <>
      <p className="mb-6 text-sm text-ink-soft">
        {before}
        <span className="font-medium text-ink" dir="ltr">
          {reset.user.email}
        </span>
        {after}
      </p>
      <ResetPasswordForm token={token} />
    </>
  );
}
