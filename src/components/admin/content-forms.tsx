"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, CircleCheck, Plus, Trash } from "lucide-react";
import { saveContentSection, type ContentFormState } from "@/actions/admin/content";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/store/product-image";
import { HIGHLIGHT_ICONS, type ContentKey, type HighlightIcon, type Localized, type SiteContent } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

const empty: ContentFormState = {};

/** Section state + a save action that submits the whole section as JSON. */
function useSection<K extends ContentKey>(key: K, initial: SiteContent[K]) {
  const [value, setValue] = useState<SiteContent[K]>(initial);
  const [state, dispatch, pending] = useActionState(saveContentSection.bind(null, key), empty);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    formData.set("payload", JSON.stringify(value));
    startTransition(() => dispatch(formData));
  };
  return { value, setValue, state, pending, onSubmit };
}

function SectionCard({
  title,
  description,
  state,
  pending,
  onSubmit,
  children,
}: {
  title: string;
  description: ReactNode;
  state: ContentFormState;
  pending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      <div className="space-y-5 px-5 py-5">{children}</div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-3">
        {state.error && !pending && <span className="text-sm text-danger">{state.error}</span>}
        {state.savedAt && !state.error && !pending && (
          <span className="flex items-center gap-1.5 text-sm text-success">
            <CircleCheck className="h-4 w-4" /> Saved — live on the store
          </span>
        )}
        <Button type="submit" size="sm" loading={pending}>
          Save
        </Button>
      </div>
    </form>
  );
}

function LocalizedField({
  label,
  value,
  onChange,
  errors,
  path,
  multiline = false,
  maxLength,
  hint,
}: {
  label: string;
  value: Localized;
  onChange: (value: Localized) => void;
  errors?: Record<string, string>;
  path: string;
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-ink-soft">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {(["en", "ar"] as const).map((lang) => {
          const error = errors?.[`${path}.${lang}`];
          return (
            <label key={lang} className="block space-y-1">
              <span className="flex justify-between text-[11px] uppercase tracking-wider text-muted">
                {lang === "en" ? "English" : "Arabic"}
                {maxLength ? (
                  <span className={cn(value[lang].length > maxLength && "text-danger")}>
                    {value[lang].length}/{maxLength}
                  </span>
                ) : null}
              </span>
              {multiline ? (
                <Textarea
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  lang={lang}
                  rows={3}
                  value={value[lang]}
                  onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                  invalid={Boolean(error)}
                />
              ) : (
                <Input
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  lang={lang}
                  value={value[lang]}
                  onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                  invalid={Boolean(error)}
                />
              )}
              {error && <span className="block text-xs text-danger">{error}</span>}
            </label>
          );
        })}
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </fieldset>
  );
}

function TextField({
  label,
  value,
  onChange,
  error,
  placeholder,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  hint?: string;
  type?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <Input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} invalid={Boolean(error)} dir="ltr" />
      {error ? <span className="block text-xs text-danger">{error}</span> : hint ? <span className="block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

// ─── Sections ────────────────────────────────────────────────────────────────

export function AnnouncementForm({ initial }: { initial: SiteContent["announcement"] }) {
  const { value, setValue, state, pending, onSubmit } = useSection("announcement", initial);
  return (
    <SectionCard title="Announcement bar" description="The dark strip at the very top of every page." state={state} pending={pending} onSubmit={onSubmit}>
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => setValue({ ...value, enabled: e.target.checked })}
          className="h-4 w-4 accent-ink"
        />
        Show the announcement bar
      </label>
      <LocalizedField label="Message" path="text" value={value.text} onChange={(text) => setValue({ ...value, text })} errors={state.fieldErrors} maxLength={160} />
      {value.enabled && value.text.en && (
        <div className="rounded-lg bg-ink px-4 py-2 text-center text-xs text-white/90">{value.text.en}</div>
      )}
    </SectionCard>
  );
}

export function HeroForm({ initial }: { initial: SiteContent["hero"] }) {
  const { value, setValue, state, pending, onSubmit } = useSection("hero", initial);
  const errors = state.fieldErrors;
  const set = <F extends keyof typeof value>(field: F) => (v: (typeof value)[F]) => setValue({ ...value, [field]: v });
  const validImage = value.image.startsWith("/") || value.image.startsWith("https://");

  return (
    <SectionCard title="Home page hero" description="The large banner at the top of the home page." state={state} pending={pending} onSubmit={onSubmit}>
      <LocalizedField label="Small heading above the title" path="eyebrow" value={value.eyebrow} onChange={set("eyebrow")} errors={errors} maxLength={60} />
      <LocalizedField label="Title" path="title" value={value.title} onChange={set("title")} errors={errors} maxLength={120} />
      <LocalizedField label="Text" path="subtitle" value={value.subtitle} onChange={set("subtitle")} errors={errors} multiline maxLength={300} />
      <div className="grid gap-5 lg:grid-cols-2">
        <LocalizedField label="Main button (opens the shop)" path="ctaLabel" value={value.ctaLabel} onChange={set("ctaLabel")} errors={errors} maxLength={40} />
        <LocalizedField
          label="Second button (new arrivals)"
          path="secondaryCtaLabel"
          value={value.secondaryCtaLabel}
          onChange={set("secondaryCtaLabel")}
          errors={errors}
          maxLength={40}
          hint="Leave both empty to hide this button."
        />
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-[1fr_9rem]">
        <TextField
          label="Image URL"
          value={value.image}
          onChange={set("image")}
          error={errors?.image}
          placeholder="https://res.cloudinary.com/…/hero.jpg"
          hint="Portrait photo, about 4:5 or 3:4. Use https://… or a path under /public such as /images/products/92848-1.jpg."
        />
        <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-sand">
          {validImage && <ProductImage src={value.image} alt="" fill sizes="144px" className="object-cover" />}
        </div>
      </div>
    </SectionCard>
  );
}

const ICON_LABELS: Record<HighlightIcon, string> = {
  banknote: "Cash",
  truck: "Delivery",
  "rotate-ccw": "Exchange",
  "shield-check": "Quality",
  sparkles: "New",
  heart: "Heart",
  shirt: "Clothing",
  gift: "Gift",
};

export function HighlightsForm({ initial }: { initial: SiteContent["highlights"] }) {
  const { value, setValue, state, pending, onSubmit } = useSection("highlights", initial);
  const items = value.items;
  const update = (index: number, patch: Partial<(typeof items)[number]>) =>
    setValue({ items: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setValue({ items: next });
  };

  return (
    <SectionCard
      title="Highlights"
      description="The row of selling points under the hero (up to 4). Remove all to hide the row."
      state={state}
      pending={pending}
      onSubmit={onSubmit}
    >
      {items.map((item, index) => (
        <div key={index} className="space-y-4 rounded-xl border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm">
              Icon
              <Select value={item.icon} onChange={(e) => update(index, { icon: e.target.value as HighlightIcon })} className="h-10 w-40 max-w-40 py-0">
                {HIGHLIGHT_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {ICON_LABELS[icon]}
                  </option>
                ))}
              </Select>
            </label>
            <div className="flex">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="rounded-md p-2 text-muted hover:bg-sand disabled:opacity-30" aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === items.length - 1}
                className="rounded-md p-2 text-muted hover:bg-sand disabled:opacity-30"
                aria-label="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setValue({ items: items.filter((_, i) => i !== index) })}
                className="rounded-md p-2 text-muted hover:bg-sand hover:text-danger"
                aria-label="Remove highlight"
              >
                <Trash className="h-4 w-4" />
              </button>
            </div>
          </div>
          <LocalizedField label="Title" path={`items.${index}.title`} value={item.title} onChange={(title) => update(index, { title })} errors={state.fieldErrors} maxLength={60} />
          <LocalizedField label="Text" path={`items.${index}.text`} value={item.text} onChange={(text) => update(index, { text })} errors={state.fieldErrors} maxLength={160} />
        </div>
      ))}
      {items.length < 4 && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setValue({ items: [...items, { icon: "sparkles", title: { en: "", ar: "" }, text: { en: "", ar: "" } }] })}
        >
          <Plus className="h-4 w-4" /> Add highlight
        </Button>
      )}
    </SectionCard>
  );
}

export function FooterForm({ initial }: { initial: SiteContent["footer"] }) {
  const { value, setValue, state, pending, onSubmit } = useSection("footer", initial);
  const errors = state.fieldErrors;
  const set = (field: keyof typeof value) => (v: string) => setValue({ ...value, [field]: v });

  return (
    <SectionCard
      title="Footer & contact"
      description="Shown in the footer of every page. The WhatsApp number also receives “Order via WhatsApp” messages."
      state={state}
      pending={pending}
      onSubmit={onSubmit}
    >
      <LocalizedField label="Tagline" path="tagline" value={value.tagline} onChange={(tagline) => setValue({ ...value, tagline })} errors={errors} multiline maxLength={300} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="WhatsApp number" value={value.whatsapp} onChange={set("whatsapp")} error={errors?.whatsapp} placeholder="201001234567" hint="International format, no + or spaces" />
        <TextField label="Phone (optional)" value={value.phone} onChange={set("phone")} error={errors?.phone} placeholder="0100 123 4567" />
        <TextField label="Email (optional)" type="email" value={value.email} onChange={set("email")} error={errors?.email} placeholder="hello@arzu.com" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Instagram link" value={value.instagram} onChange={set("instagram")} error={errors?.instagram} placeholder="https://instagram.com/…" />
        <TextField label="Facebook link" value={value.facebook} onChange={set("facebook")} error={errors?.facebook} placeholder="https://facebook.com/…" />
        <TextField label="TikTok link" value={value.tiktok} onChange={set("tiktok")} error={errors?.tiktok} placeholder="https://tiktok.com/@…" />
      </div>
    </SectionCard>
  );
}

export function SeoForm({ initial }: { initial: SiteContent["seo"] }) {
  const { value, setValue, state, pending, onSubmit } = useSection("seo", initial);
  return (
    <SectionCard
      title="Search engines & sharing"
      description="Title and description shown on Google and when the store link is shared on WhatsApp or Facebook."
      state={state}
      pending={pending}
      onSubmit={onSubmit}
    >
      <LocalizedField label="Site title" path="title" value={value.title} onChange={(title) => setValue({ ...value, title })} errors={state.fieldErrors} maxLength={70} />
      <LocalizedField
        label="Description"
        path="description"
        value={value.description}
        onChange={(description) => setValue({ ...value, description })}
        errors={state.fieldErrors}
        multiline
        maxLength={170}
      />
    </SectionCard>
  );
}
