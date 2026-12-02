"use client";

import { useActionState } from "react";
import { acceptInvite, acceptInviteWithNewAccount, type AcceptInviteState } from "@/actions/invite";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { submitWithoutReset } from "@/lib/submit-without-reset";

const empty: AcceptInviteState = {};

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger" role="alert">
      {message}
    </p>
  );
}

export function AcceptInviteButton({ token }: { token: string }) {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(acceptInvite.bind(null, token), empty);
  return (
    <form onSubmit={submitWithoutReset(action)} className="space-y-3">
      <input type="hidden" name="locale" value={locale} />
      <ErrorNote message={state.error} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {dict.invite.accept}
      </Button>
    </form>
  );
}

export function NewAdminAccountForm({ token, email }: { token: string; email: string }) {
  const { dict, locale } = useDictionary();
  const [state, action, pending] = useActionState(acceptInviteWithNewAccount.bind(null, token), empty);
  const errors = state.fieldErrors ?? {};
  return (
    <form onSubmit={submitWithoutReset(action)} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <h2 className="text-base font-semibold">{dict.invite.createAccount}</h2>
      <Field label={dict.account.email} htmlFor="invite-email">
        <Input id="invite-email" value={email} readOnly disabled dir="ltr" className="rtl:text-end" />
      </Field>
      <Field label={dict.account.name} htmlFor="name" error={errors.name}>
        <Input id="name" name="name" autoComplete="name" required invalid={Boolean(errors.name)} />
      </Field>
      <Field label={dict.account.password} htmlFor="password" error={errors.password} hint={dict.validation.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required invalid={Boolean(errors.password)} />
      </Field>
      <Field label={dict.invite.confirmPassword} htmlFor="confirmPassword" error={errors.confirmPassword}>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          invalid={Boolean(errors.confirmPassword)}
        />
      </Field>
      <ErrorNote message={state.error} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {dict.invite.accept}
      </Button>
    </form>
  );
}
