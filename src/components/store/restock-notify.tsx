"use client";

import { useRef, useState, useTransition } from "react";
import { Bell, Check } from "lucide-react";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { requestRestock } from "@/actions/restock";
import { t } from "@/lib/i18n/interpolate";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Notice = { tone: "error" | "info"; text: string };

/** Keeps a phone number or size like "3XL" in one left-to-right piece inside Arabic text. */
const ltr = (value: string) => `\u2066${value}\u2069`;

/**
 * "Notify me when available" for a sold-out size, shown instead of Add to cart. Signed-in
 * customers with a known number are done in one tap; others are asked for their WhatsApp
 * number. Render with `key={size id}` so it starts fresh for each size.
 */
export function RestockNotify({ variant, onNeedSize }: { variant: { id: string; size: string } | null; onNeedSize: () => void }) {
  const { dict, locale } = useDictionary();
  const [askPhone, setAskPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const phoneRef = useRef<HTMLInputElement>(null);

  const submit = (typedPhone?: string) => {
    if (!variant) {
      onNeedSize();
      return;
    }
    setNotice(null);
    startTransition(async () => {
      const result = await requestRestock({ variantId: variant.id, phone: typedPhone, locale });
      if (result.status === "saved") setSaved(t(dict.product.notifySaved, { phone: ltr(result.phone), size: ltr(variant.size) }));
      else if (result.status === "needPhone") {
        setAskPhone(true);
        requestAnimationFrame(() => phoneRef.current?.focus());
      } else if (result.status === "invalidPhone") setNotice({ tone: "error", text: dict.validation.phone });
      else if (result.status === "inStock") setNotice({ tone: "info", text: t(dict.product.notifyBackInStock, { size: ltr(variant.size) }) });
      else setNotice({ tone: "error", text: dict.product.notifyError });
    });
  };

  if (saved) {
    return (
      <p className="flex items-start gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
        <Check className="mt-0.5 h-4 w-4 shrink-0" /> <span>{saved}</span>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {variant && <p className="text-sm text-ink-soft">{t(dict.product.notifyHint, { size: ltr(variant.size) })}</p>}
      {askPhone ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(phone);
          }}
        >
          <label className="sr-only" htmlFor="restock-phone">
            {dict.product.notifyPhone}
          </label>
          <input
            ref={phoneRef}
            id="restock-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={dict.product.notifyPhone}
            className={cn(
              "h-12 min-w-0 flex-1 rounded-full border bg-surface px-5 text-sm focus:outline-none placeholder:text-start",
              notice?.tone === "error" ? "border-danger" : "border-line focus:border-ink",
            )}
          />
          <Button type="submit" size="lg" className="h-12" loading={pending}>
            {dict.product.notifySubmit}
          </Button>
        </form>
      ) : (
        <Button type="button" size="lg" className="h-12 w-full" onClick={() => submit()} loading={pending}>
          <Bell className="h-4 w-4" /> {dict.product.notifyMe}
        </Button>
      )}
      {notice && (
        <p className={cn("text-sm", notice.tone === "error" ? "text-danger" : "text-success")} role="alert">
          {notice.text}
        </p>
      )}
    </div>
  );
}
