"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Textarea } from "@/components/ui/field";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dirFor, locales, type Locale } from "@/lib/i18n/config";
import {
  CUSTOMER_MESSAGE_KINDS,
  CUSTOMER_MESSAGE_LABELS,
  whatsAppLink,
  type CustomerMessageKind,
  type CustomerMessages,
} from "@/lib/whatsapp";

const LANGUAGE_LABELS: Record<Locale, string> = { en: "English", ar: "العربية" };

/**
 * Pick a ready-made message for the customer (the one for the order's current status
 * is preselected), edit it if needed, then open WhatsApp with it typed in.
 * Re-mount with a new `key` when the order's status changes so the suggestion follows.
 */
export function CustomerMessage({
  phone,
  messages,
  locale: initialLocale,
  suggested,
}: {
  /** Customer's number, international digits only (e.g. 201012345678). */
  phone: string;
  messages: CustomerMessages;
  locale: Locale;
  suggested: CustomerMessageKind;
}) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [kind, setKind] = useState<CustomerMessageKind>(suggested);
  const [text, setText] = useState(messages[initialLocale][suggested]);
  const [copied, setCopied] = useState(false);

  const choose = (nextKind: CustomerMessageKind, nextLocale: Locale) => {
    setKind(nextKind);
    setLocale(nextLocale);
    setText(messages[nextLocale][nextKind]);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">WhatsApp message</h3>
        <div role="group" aria-label="Message language" className="flex rounded-full border border-line p-0.5 text-xs">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-pressed={l === locale}
              onClick={() => choose(kind, l)}
              className={cn("rounded-full px-2.5 py-1", l === locale ? "bg-ink text-white" : "text-muted hover:text-ink")}
            >
              {LANGUAGE_LABELS[l]}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Message" className="flex flex-wrap gap-1.5">
        {CUSTOMER_MESSAGE_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === kind}
            onClick={() => choose(k, locale)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs transition-colors",
              k === kind ? "border-ink bg-ink text-white" : "border-line text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {CUSTOMER_MESSAGE_LABELS[k]}
          </button>
        ))}
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        dir={dirFor(locale)}
        lang={locale}
        aria-label="Message text"
        className="text-sm leading-relaxed"
      />

      <div className="flex gap-2">
        <a
          href={whatsAppLink(text.trim(), phone)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("primary", "sm", "flex-1 bg-[#1f9d55]! hover:bg-[#188046]!")}
        >
          <MessageCircle className="h-4 w-4" /> Open in WhatsApp
        </a>
        <button type="button" onClick={copy} className={buttonClasses("outline", "sm")} aria-label="Copy message">
          {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="text-xs text-muted">WhatsApp opens with this message typed in. Check it, then press send.</p>
    </div>
  );
}
