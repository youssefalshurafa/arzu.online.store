"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CircleCheck, MailCheck, MessageCircle } from "lucide-react";
import {
  changeMyPassword,
  requestPasswordReset,
  resetPassword,
  type ForgotPasswordState,
  type PasswordFormState,
} from "@/actions/password";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { localePath } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/interpolate";
import { actionFormProps } from "@/lib/submit-without-reset";
import { whatsAppLink } from "@/lib/whatsapp";

const whatsappButton = "bg-[#1f9d55]! hover:bg-[#188046]!";

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
      {message}
    </p>
  );
}

/**
 * "Forgot password". With email set up, sends a reset link by email. Without it, opens
 * WhatsApp with a message to the store, and an admin replies with a reset link.
 */
export function ForgotPasswordForm({ emailMode, storeWhatsApp }: { emailMode: boolean; storeWhatsApp: string }) {
  const { dict, locale } = useDictionary();
  const p = dict.password;
  const [state, action, pending] = useActionState(requestPasswordReset, {} as ForgotPasswordState);
  const [email, setEmail] = useState("");
  const [opened, setOpened] = useState(false);
  const whatsapp = whatsAppLink(t(p.whatsappMessage, { email: email.trim() || state.sentTo || "" }), storeWhatsApp);
  const backToSignIn = (
    <Link href={localePath(locale, "/login")} className="text-sm font-medium text-ink underline underline-offset-4">
      {p.backToSignIn}
    </Link>
  );

  if (state.sentTo) {
    return (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto h-10 w-10 text-success" strokeWidth={1.5} />
        <h2 className="text-lg font-semibold">{p.sentTitle}</h2>
        <p className="text-sm text-ink-soft">{t(p.sent, { email: state.sentTo })}</p>
        <p className="text-sm text-muted">{p.sentHelp}</p>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClasses("outline", "sm")}>
          <MessageCircle className="h-4 w-4 text-[#1f9d55]" /> {p.whatsappButton}
        </a>
        <p>{backToSignIn}</p>
      </div>
    );
  }

  const emailField = (
    <Field label={dict.account.email} htmlFor="email">
      <Input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        dir="ltr"
        className="rtl:text-end"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </Field>
  );

  if (!emailMode) {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          window.open(whatsapp, "_blank", "noopener,noreferrer");
          setOpened(true);
        }}
      >
        {emailField}
        <Button type="submit" size="lg" className={`w-full ${whatsappButton}`}>
          <MessageCircle className="h-5 w-5" /> {p.whatsappButton}
        </Button>
        {opened && (
          <p className="flex gap-2 text-sm text-success" role="status">
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" /> {p.whatsappOpened}
          </p>
        )}
        <p className="text-center">{backToSignIn}</p>
      </form>
    );
  }

  return (
    <form {...actionFormProps(action)} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {emailField}
      <FormError message={state.error} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? p.sending : p.sendLink}
      </Button>
      <p className="text-center">{backToSignIn}</p>
    </form>
  );
}

function NewPasswordFields({ errors }: { errors: Record<string, string> }) {
  const { dict } = useDictionary();
  const p = dict.password;
  return (
    <>
      <Field label={p.newPassword} htmlFor="newPassword" error={errors.newPassword} hint={errors.newPassword ? undefined : p.passwordHint}>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} required invalid={Boolean(errors.newPassword)} />
      </Field>
      <Field label={p.confirmPassword} htmlFor="confirmPassword" error={errors.confirmPassword}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required invalid={Boolean(errors.confirmPassword)} />
      </Field>
    </>
  );
}

/** The page a reset link opens: choose a new password, then you're signed in. */
export function ResetPasswordForm({ token }: { token: string }) {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(resetPassword.bind(null, token), {} as PasswordFormState);

  return (
    <form {...actionFormProps(action)} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <NewPasswordFields errors={state.fieldErrors ?? {}} />
      <FormError message={state.error} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? dict.password.saving : dict.password.save}
      </Button>
    </form>
  );
}

/** "My account": change your password, or set one if you only sign in with Google. */
export function AccountPasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { dict, locale } = useDictionary();
  const p = dict.password;
  const [state, action, pending] = useActionState(changeMyPassword, {} as PasswordFormState);
  const errors = state.fieldErrors ?? {};
  // Clear the fields after a successful save.
  const [formKey, setFormKey] = useState(0);
  const [lastSaved, setLastSaved] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== lastSaved) {
    setLastSaved(state.savedAt);
    setFormKey((k) => k + 1);
  }

  return (
    <form key={formKey} {...actionFormProps(action)} className="max-w-sm space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {hasPassword ? (
        <Field label={p.currentPassword} htmlFor="currentPassword" error={errors.currentPassword}>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            invalid={Boolean(errors.currentPassword)}
          />
        </Field>
      ) : (
        <p className="text-sm text-muted">{p.setIntro}</p>
      )}
      <NewPasswordFields errors={errors} />
      <FormError message={state.error} />
      {state.savedAt && !pending && (
        <p className="flex items-center gap-1.5 text-sm text-success" role="status">
          <CircleCheck className="h-4 w-4" /> {p.changed}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {hasPassword ? p.change : p.set}
      </Button>
    </form>
  );
}
