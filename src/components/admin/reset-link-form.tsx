"use client";

import { useActionState, useState } from "react";
import { CircleCheck, Mail, MessageCircle } from "lucide-react";
import { createResetLink, type ResetLinkResult } from "@/actions/admin/password-links";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { CopyButton } from "@/components/store/copy-button";
import { actionFormProps } from "@/lib/submit-without-reset";

/** Creates a one-time "set a new password" link for someone who forgot theirs. */
export function ResetLinkForm({ validHours }: { validHours: number }) {
  const [state, action, pending] = useActionState(createResetLink, {} as ResetLinkResult);
  const [email, setEmail] = useState("");
  const reset = state.reset;

  return (
    <div className="space-y-4">
      <form {...actionFormProps(action)} className="flex flex-wrap items-start gap-2">
        <Input
          name="email"
          type="email"
          required
          placeholder="customer@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Their account email"
          invalid={Boolean(state.error)}
          className="h-10 max-w-sm flex-1"
        />
        <Button type="submit" loading={pending} className="h-10">
          Create link
        </Button>
      </form>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      {reset && !pending && (
        <div className="space-y-3 rounded-xl border border-success/30 bg-success/5 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-success">
            <CircleCheck className="h-4 w-4 shrink-0" /> Link created for {reset.name} ({reset.email}). Send it to them:
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={reset.link}
              onFocus={(e) => e.currentTarget.select()}
              className="h-9 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 font-mono text-xs"
              aria-label="Reset link"
            />
            <CopyButton value={reset.link} label="Copy" copiedLabel="Copied" />
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={reset.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("primary", "sm", "bg-[#1f9d55]! hover:bg-[#188046]!")}
            >
              <MessageCircle className="h-4 w-4" /> {reset.hasPhone ? "Send on WhatsApp" : "Send on WhatsApp (choose chat)"}
            </a>
            <a href={reset.mailto} className={buttonClasses("outline", "sm")}>
              <Mail className="h-4 w-4" /> Send from my email app
            </a>
          </div>
          <p className="text-xs text-muted">
            The link works once, for {validHours} hours, and replaces any earlier link. It is shown only now — create a new one if it
            gets lost.
          </p>
        </div>
      )}
    </div>
  );
}
