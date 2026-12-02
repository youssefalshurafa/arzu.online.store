"use client";

import { useActionState, useState, useTransition } from "react";
import { CircleCheck, Mail, RefreshCw, UserMinus, X } from "lucide-react";
import { inviteAdmin, removeAdmin, renewInvite, revokeInvite, type InviteResult } from "@/actions/admin/admins";
import { changePassword, type PasswordFormState } from "@/actions/admin/account";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { CopyButton } from "@/components/store/copy-button";
import { submitWithoutReset } from "@/lib/submit-without-reset";

/** Shows a freshly created invitation link with ways to send it. */
function InviteLinkCard({ invite }: { invite: NonNullable<InviteResult["invite"]> }) {
  return (
    <div className="space-y-3 rounded-xl border border-success/30 bg-success/5 p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-success">
        <CircleCheck className="h-4 w-4" />
        {invite.emailed ? `Invitation emailed to ${invite.email}.` : `Invitation created for ${invite.email}. Send them this link:`}
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={invite.link}
          onFocus={(e) => e.currentTarget.select()}
          className="h-9 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 font-mono text-xs"
          aria-label="Invitation link"
        />
        <CopyButton value={invite.link} label="Copy" copiedLabel="Copied" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={invite.mailto} className={buttonClasses("outline", "sm")}>
          <Mail className="h-4 w-4" /> {invite.emailed ? "Send again from my email app" : "Send from my email app"}
        </a>
        <span className="text-xs text-muted">The link works once and expires in 7 days. It is shown only now — create a new one if it gets lost.</span>
      </div>
    </div>
  );
}

export function InviteAdminForm() {
  const [state, action, pending] = useActionState(inviteAdmin, {} as InviteResult);
  const [email, setEmail] = useState("");
  const [lastSaved, setLastSaved] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== lastSaved) {
    setLastSaved(state.savedAt);
    setEmail("");
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submitWithoutReset(action)} className="flex flex-wrap items-start gap-2">
        <Input
          name="email"
          type="email"
          required
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Email address to invite"
          invalid={Boolean(state.error)}
          className="h-10 max-w-sm flex-1"
        />
        <Button type="submit" loading={pending} className="h-10">
          Invite admin
        </Button>
      </form>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.invite && <InviteLinkCard invite={state.invite} />}
    </div>
  );
}

export function PendingInviteActions({ inviteId }: { inviteId: string }) {
  const [renewed, setRenewed] = useState<InviteResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-2">
      <div className="flex justify-end gap-1">
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => setRenewed(await renewInvite(inviteId)))}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-soft hover:bg-sand disabled:opacity-50"
          title="Create a new link (the old one stops working)"
        >
          <RefreshCw className="h-3.5 w-3.5" /> New link
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Cancel this invitation? The link will stop working.")) startTransition(() => revokeInvite(inviteId));
          }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-sand hover:text-danger disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" /> Cancel
        </button>
      </div>
      {renewed?.error && <p className="text-end text-xs text-danger">{renewed.error}</p>}
      {renewed?.invite && <InviteLinkCard invite={renewed.invite} />}
    </div>
  );
}

export function RemoveAdminButton({ userId, label }: { userId: string; label: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Remove ${label} as admin? They will lose access to the dashboard immediately.`)) return;
          startTransition(async () => {
            const result = await removeAdmin(userId);
            setError(result.error ?? null);
          });
        }}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:bg-sand hover:text-danger disabled:opacity-50"
      >
        <UserMinus className="h-3.5 w-3.5" /> {pending ? "Removing…" : "Remove admin"}
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {} as PasswordFormState);
  const errors = state.fieldErrors ?? {};
  const [formKey, setFormKey] = useState(0);
  const [lastSaved, setLastSaved] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== lastSaved) {
    setLastSaved(state.savedAt);
    setFormKey((k) => k + 1);
  }

  return (
    <form key={formKey} onSubmit={submitWithoutReset(action)} className="max-w-sm space-y-4">
      <Field label="Current password" htmlFor="currentPassword" error={errors.currentPassword}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required invalid={Boolean(errors.currentPassword)} />
      </Field>
      <Field label="New password" htmlFor="newPassword" error={errors.newPassword} hint="At least 8 characters. A long phrase is easiest to remember.">
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} required invalid={Boolean(errors.newPassword)} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirmPassword" error={errors.confirmPassword}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required invalid={Boolean(errors.confirmPassword)} />
      </Field>
      {state.savedAt && !pending && (
        <p className="flex items-center gap-1.5 text-sm text-success">
          <CircleCheck className="h-4 w-4" /> Password changed.
        </p>
      )}
      <Button type="submit" loading={pending}>
        Change password
      </Button>
    </form>
  );
}
