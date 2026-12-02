import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { getSessionUser } from "@/lib/auth-guard";
import { accountExists, findUsableInvite } from "@/lib/invites";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { localePath, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/interpolate";
import { AcceptInviteButton, NewAdminAccountForm } from "@/components/store/invite-forms";
import { Button, buttonClasses } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false } };

export default async function InvitePage({ params }: PageProps<"/[lang]/invite/[token]">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-md py-14">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-soft text-rose-dark">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <h1 className="font-display text-3xl font-medium">{dict.invite.title}</h1>
      </div>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-sand" />}>
          <InviteContent params={params} locale={locale} dict={dict} />
        </Suspense>
      </div>
    </div>
  );
}

async function InviteContent({ params, locale, dict }: { params: Promise<{ token: string }>; locale: Locale; dict: Dictionary }) {
  const { token } = await params;
  const [invite, user] = await Promise.all([findUsableInvite(token), getSessionUser()]);

  if (!invite) {
    return (
      <div className="space-y-5 text-center">
        <p className="text-sm text-ink-soft">{dict.invite.invalid}</p>
        <Link href={localePath(locale, "/")} className={buttonClasses("outline")}>
          {dict.invite.backToStore}
        </Link>
      </div>
    );
  }

  const invitePath = localePath(locale, `/invite/${token}`);
  const [forBefore, forAfter = ""] = dict.invite.forEmail.split("{email}");
  const intro = (
    <div className="mb-6 space-y-1 text-sm text-ink-soft">
      <p>{dict.invite.intro}</p>
      <p>
        {forBefore}
        <span className="font-medium text-ink" dir="ltr">
          {invite.email}
        </span>
        {forAfter}
      </p>
      {invite.invitedBy?.name && <p className="text-muted">{t(dict.invite.invitedBy, { name: invite.invitedBy.name })}</p>}
    </div>
  );

  if (user && user.email.toLowerCase() === invite.email) {
    return (
      <>
        {intro}
        <AcceptInviteButton token={token} />
      </>
    );
  }

  if (user) {
    return (
      <>
        {intro}
        <p className="mb-4 rounded-lg bg-sand px-3 py-2 text-sm">{t(dict.invite.wrongAccount, { current: user.email, email: invite.email })}</p>
        <form action={signOutAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="callbackUrl" value={invitePath} />
          <Button type="submit" variant="outline" className="w-full">
            {dict.account.signOut}
          </Button>
        </form>
      </>
    );
  }

  if (await accountExists(invite.email)) {
    return (
      <>
        {intro}
        <p className="mb-4 text-sm">{dict.invite.signInToAccept}</p>
        <Link
          href={`${localePath(locale, "/login")}?callbackUrl=${encodeURIComponent(invitePath)}`}
          className={buttonClasses("primary", "lg", "w-full")}
        >
          {dict.account.signIn}
        </Link>
      </>
    );
  }

  return (
    <>
      {intro}
      <NewAdminAccountForm token={token} email={invite.email} />
    </>
  );
}
