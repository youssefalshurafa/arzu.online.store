import { Suspense } from "react";
import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content/queries";
import { emailEnabled } from "@/lib/email";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { ForgotPasswordForm } from "@/components/store/password-forms";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.password.forgotTitle, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const emailMode = emailEnabled();

  return (
    <div className="container-page max-w-md py-14">
      <h1 className="font-display text-4xl font-medium">{dict.password.forgotTitle}</h1>
      <p className="mt-2 text-sm text-muted">{emailMode ? dict.password.forgotIntro : dict.password.forgotIntroWhatsapp}</p>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-sand" />}>
          <ForgotPassword emailMode={emailMode} />
        </Suspense>
      </div>
    </div>
  );
}

async function ForgotPassword({ emailMode }: { emailMode: boolean }) {
  const content = await getSiteContent();
  return <ForgotPasswordForm emailMode={emailMode} storeWhatsApp={content.footer.whatsapp} />;
}
