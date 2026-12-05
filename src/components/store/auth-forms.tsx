"use client";

import { actionFormProps } from "@/lib/submit-without-reset";
import { useActionState } from "react";
import Link from "next/link";
import { googleSignInAction, loginAction, registerAction, type AuthFormState } from "@/actions/auth";
import { trackOrderAction, type TrackState } from "@/actions/track";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { localePath } from "@/lib/i18n/config";

const empty: AuthFormState = {};

function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  const { dict, locale } = useDictionary();
  return (
    <form action={googleSignInAction}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Button type="submit" variant="outline" className="w-full">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.3 6.6 2.3 12s4.3 9.8 9.7 9.8c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
        {dict.account.continueWithGoogle}
      </Button>
    </form>
  );
}

function Divider() {
  const { dict } = useDictionary();
  return (
    <div className="flex items-center gap-3 text-xs text-muted">
      <span className="h-px flex-1 bg-line" />
      {dict.account.or}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LoginForm({ callbackUrl, googleEnabled }: { callbackUrl: string; googleEnabled: boolean }) {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(loginAction, empty);

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <>
          <GoogleButton callbackUrl={callbackUrl} />
          <Divider />
        </>
      )}
      <form {...actionFormProps(action)} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Field label={dict.account.email} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required dir="ltr" className="rtl:text-end" />
        </Field>
        <Field label={dict.account.password} htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <p className="-mt-2 text-end">
          <Link href={localePath(locale, "/forgot-password")} className="text-xs text-muted underline-offset-4 hover:text-ink hover:underline">
            {dict.password.forgotLink}
          </Link>
        </p>
        {state.error && (
          <p className="rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
            {state.error}
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" loading={pending}>
          {pending ? dict.account.signingIn : dict.account.signIn}
        </Button>
      </form>
      <p className="text-center text-sm text-muted">
        {dict.account.noAccount}{" "}
        <Link
          href={`${localePath(locale, "/register")}?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          {dict.account.register}
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({ callbackUrl, googleEnabled }: { callbackUrl: string; googleEnabled: boolean }) {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(registerAction, empty);
  const errors = state.fieldErrors ?? {};

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <>
          <GoogleButton callbackUrl={callbackUrl} />
          <Divider />
        </>
      )}
      <form {...actionFormProps(action)} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Field label={dict.account.name} htmlFor="name" error={errors.name}>
          <Input id="name" name="name" autoComplete="name" required invalid={Boolean(errors.name)} />
        </Field>
        <Field label={dict.account.email} htmlFor="email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required dir="ltr" className="rtl:text-end" invalid={Boolean(errors.email)} />
        </Field>
        <Field label={dict.account.phone} htmlFor="phone" error={errors.phone}>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" dir="ltr" className="rtl:text-end" invalid={Boolean(errors.phone)} />
        </Field>
        <Field label={dict.account.password} htmlFor="password" error={errors.password}>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required invalid={Boolean(errors.password)} />
        </Field>
        {state.error && (
          <p className="rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
            {state.error}
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" loading={pending}>
          {pending ? dict.account.creating : dict.account.register}
        </Button>
      </form>
      <p className="text-center text-sm text-muted">
        {dict.account.haveAccount}{" "}
        <Link
          href={`${localePath(locale, "/login")}?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          {dict.account.signIn}
        </Link>
      </p>
    </div>
  );
}

export function TrackOrderForm() {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(trackOrderAction, {} as TrackState);
  return (
    <form {...actionFormProps(action)} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <Field label={dict.track.orderNumber} htmlFor="orderNumber">
        <Input id="orderNumber" name="orderNumber" required dir="ltr" placeholder={dict.track.orderNumberPlaceholder} className="rtl:text-end" />
      </Field>
      <Field label={dict.track.phone} htmlFor="phone">
        <Input id="phone" name="phone" type="tel" inputMode="tel" required dir="ltr" placeholder="01X XXXX XXXX" className="rtl:text-end" />
      </Field>
      {state.error && (
        <p className="rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" size="lg" loading={pending}>
        {dict.track.submit}
      </Button>
    </form>
  );
}
