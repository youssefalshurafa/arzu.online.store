import { Suspense } from "react";
import type { Metadata } from "next";
import { googleEnabled } from "@/auth";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { LoginForm } from "@/components/store/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.account.signIn, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-md py-14">
      <h1 className="font-display text-4xl font-medium">{dict.account.signIn}</h1>
      <p className="mt-2 text-sm text-muted">{dict.account.guestNote}</p>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-sand" />}>
          <LoginWithCallback searchParams={searchParams} locale={locale} />
        </Suspense>
      </div>
    </div>
  );
}

async function LoginWithCallback({
  searchParams,
  locale,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  locale: Locale;
}) {
  const raw = (await searchParams).callbackUrl;
  const callbackUrl = typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") ? raw : localePath(locale, "/account");
  return <LoginForm callbackUrl={callbackUrl} googleEnabled={googleEnabled} />;
}
