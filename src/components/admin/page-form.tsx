"use client";

import { useActionState, useState, useTransition } from "react";
import { CircleCheck, Trash } from "lucide-react";
import { deletePage, savePage, type ContentFormState } from "@/actions/admin/content";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import { slugify } from "@/lib/utils";

export type PageFormValues = {
  id?: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  isPublished: boolean;
  showInFooter: boolean;
  sortOrder: number;
};

const FORMAT_HINT = "Leave a blank line between paragraphs. Start a line with “## ” for a heading or “- ” for a bullet point.";

export function PageForm({ page }: { page?: PageFormValues }) {
  const [state, action, pending] = useActionState(savePage, {} as ContentFormState);
  const errors = state.fieldErrors ?? {};
  const [values, setValues] = useState<PageFormValues>(
    page ?? { slug: "", titleEn: "", titleAr: "", bodyEn: "", bodyAr: "", isPublished: true, showInFooter: true, sortOrder: 0 },
  );
  const set = (field: keyof PageFormValues) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const suggestedSlug = slugify(values.titleEn);

  return (
    <form onSubmit={submitWithoutReset(action)} className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div className="space-y-6">
        {state.error && <p className="rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger">{state.error}</p>}
        {state.savedAt && !state.error && !pending && (
          <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
            <CircleCheck className="h-4 w-4" /> Page saved — live on the store.
          </p>
        )}

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">English</h2>
          <Field label="Title" htmlFor="titleEn" error={errors.titleEn}>
            <Input id="titleEn" name="titleEn" value={values.titleEn} onChange={set("titleEn")} invalid={Boolean(errors.titleEn)} required />
          </Field>
          <Field label="Text" htmlFor="bodyEn" error={errors.bodyEn} hint={FORMAT_HINT}>
            <Textarea id="bodyEn" name="bodyEn" rows={12} value={values.bodyEn} onChange={set("bodyEn")} invalid={Boolean(errors.bodyEn)} />
          </Field>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Arabic</h2>
          <Field label="Title" htmlFor="titleAr" error={errors.titleAr}>
            <Input id="titleAr" name="titleAr" dir="rtl" lang="ar" value={values.titleAr} onChange={set("titleAr")} invalid={Boolean(errors.titleAr)} required />
          </Field>
          <Field label="Text" htmlFor="bodyAr" error={errors.bodyAr} hint={FORMAT_HINT}>
            <Textarea id="bodyAr" name="bodyAr" dir="rtl" lang="ar" rows={12} value={values.bodyAr} onChange={set("bodyAr")} invalid={Boolean(errors.bodyAr)} />
          </Field>
        </section>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Settings</h2>
          <Field label="URL slug" htmlFor="slug" error={errors.slug} hint={`Page address: /pages/${slugify(values.slug) || suggestedSlug || "…"}`}>
            <Input id="slug" name="slug" value={values.slug} placeholder={suggestedSlug} onChange={set("slug")} invalid={Boolean(errors.slug)} />
          </Field>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="isPublished"
              checked={values.isPublished}
              onChange={(e) => setValues((v) => ({ ...v, isPublished: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Published
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="showInFooter"
              checked={values.showInFooter}
              onChange={(e) => setValues((v) => ({ ...v, showInFooter: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Link in the footer
          </label>
          <Field label="Order in footer" htmlFor="sortOrder">
            <Input id="sortOrder" name="sortOrder" type="number" min={0} value={values.sortOrder} onChange={set("sortOrder")} className="w-24" />
          </Field>
        </section>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {values.id ? "Save page" : "Create page"}
        </Button>
        {values.id && <DeletePageButton pageId={values.id} />}
      </aside>
    </form>
  );
}

function DeletePageButton({ pageId }: { pageId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      loading={pending}
      className="w-full text-danger hover:border-danger"
      onClick={() => {
        if (window.confirm("Delete this page permanently?")) startTransition(() => deletePage(pageId));
      }}
    >
      <Trash className="h-4 w-4" /> Delete page
    </Button>
  );
}
