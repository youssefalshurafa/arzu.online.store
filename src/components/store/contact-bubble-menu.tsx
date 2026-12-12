"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { MessageCircle, Phone, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { cn } from "@/lib/utils";

type Text = Dictionary["contactBubble"];
type Props = { whatsapp: string | null; messenger: string | null; text: Text };

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex", className)} aria-hidden>
      <MessageCircle className="h-full w-full" strokeWidth={2} />
      <Phone className="absolute inset-0 m-auto h-[42%] w-[42%]" strokeWidth={3} />
    </span>
  );
}

function MessengerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M12 1C5.8 1 1 5.53 1 11.65c0 3.2 1.31 5.97 3.45 7.88.18.16.29.38.3.62l.06 1.95a.88.88 0 0 0 1.23.78l2.18-.96a.88.88 0 0 1 .59-.05c1 .28 2.07.43 3.19.43 6.2 0 11-4.53 11-10.65S18.2 1 12 1Zm-6.6 13.8 3.23-5.13a1.65 1.65 0 0 1 2.39-.44l2.57 1.93c.24.18.56.18.79 0l3.47-2.64c.46-.35 1.07.2.76.69l-3.23 5.13a1.65 1.65 0 0 1-2.39.44l-2.57-1.93a.66.66 0 0 0-.79 0l-3.47 2.64c-.46.35-1.07-.2-.76-.69Z"
      />
    </svg>
  );
}

/** wa.me link with a greeting; on a product page it adds the page link, so the store knows which piece. */
function whatsAppHref(phone: string, text: Text, page?: Location) {
  const onProduct = page && /\/product\//.test(page.pathname);
  const message = onProduct ? `${text.productMessage} ${page.origin}${page.pathname}` : text.message;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

const bubbleClass =
  "flex h-12 items-center gap-2 rounded-full bg-ink ps-4 pe-5 text-sm font-medium text-white shadow-lg shadow-ink/25 transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function ContactBubbleMenu({ whatsapp, messenger, text }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  // The page is only known in the browser, so the product link is added when the link is clicked.
  const openWhatsApp = (e: MouseEvent<HTMLAnchorElement>) => {
    if (whatsapp) e.currentTarget.href = whatsAppHref(whatsapp, text, window.location);
    setOpen(false);
  };
  const whatsAppStart = whatsapp ? whatsAppHref(whatsapp, text) : "";
  const wrapperClass =
    "fixed end-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end sm:end-6 sm:bottom-6 print:hidden";

  // Only one way to reach the store: the bubble opens it directly.
  if (!whatsapp || !messenger) {
    return (
      <div className={wrapperClass}>
        <a
          href={whatsapp ? whatsAppStart : messenger!}
          target="_blank"
          rel="noopener noreferrer"
          onClick={whatsapp ? openWhatsApp : undefined}
          className={bubbleClass}
        >
          {whatsapp ? <WhatsAppIcon className="h-5 w-5" /> : <MessengerIcon className="h-5 w-5" />}
          {text.label}
        </a>
      </div>
    );
  }

  const optionClass = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-sand";
  return (
    <div ref={rootRef} className={wrapperClass}>
      {open && (
        <div id="contact-options" className="mb-3 w-56 rounded-2xl border border-line bg-surface p-2 shadow-xl">
          <p className="px-3 pt-1 pb-2 text-xs text-muted">{text.title}</p>
          <a href={whatsAppStart} target="_blank" rel="noopener noreferrer" onClick={openWhatsApp} className={optionClass}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25d366] text-white">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            {text.whatsapp}
          </a>
          <a href={messenger} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={optionClass}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-linear-to-br from-[#00b2ff] to-[#a033ff] text-white">
              <MessengerIcon className="h-5 w-5" />
            </span>
            {text.messenger}
          </a>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? "contact-options" : undefined}
        className={bubbleClass}
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <MessageCircle className="h-5 w-5" aria-hidden />}
        {open ? text.close : text.label}
      </button>
    </div>
  );
}
