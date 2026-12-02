"use client";

import { submitWithoutReset } from "@/lib/submit-without-reset";
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, CircleCheck, Plus, Trash, TriangleExclamationPoint } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/actions/admin/products";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/store/product-image";
import { PLUS_SIZES, REGULAR_SIZES } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { cn } from "@/lib/utils";

type VariantRow = { key: string; id?: string; size: string; color: string; sku: string; stock: number };

export type ProductFormProduct = {
  id: string;
  modelCode: string;
  titleEn: string;
  titleAr: string;
  slug: string;
  descriptionEn: string;
  descriptionAr: string;
  price: number;
  compareAtPrice: number | null;
  categoryId: string;
  images: string[];
  isFeatured: boolean;
  isActive: boolean;
  variants: { id: string; size: string; color: string | null; sku: string; stock: number }[];
};

type ProductFormProps = {
  categories: { id: string; nameEn: string }[];
  product?: ProductFormProduct;
};

let rowCounter = 0;
const newKey = () => `row-${++rowCounter}`;

export function ProductForm({ categories, product }: ProductFormProps) {
  const [state, action, pending] = useActionState(saveProduct, {} as ProductFormState);
  const errors = state.fieldErrors ?? {};

  const [values, setValues] = useState({
    modelCode: product?.modelCode ?? "",
    titleEn: product?.titleEn ?? "",
    titleAr: product?.titleAr ?? "",
    slug: product?.slug ?? "",
    descriptionEn: product?.descriptionEn ?? "",
    descriptionAr: product?.descriptionAr ?? "",
    price: product ? String(product.price) : "",
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice) : "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    isFeatured: product?.isFeatured ?? false,
    isActive: product?.isActive ?? true,
  });
  const [images, setImages] = useState<string[]>(product?.images.length ? product.images : [""]);
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.map((v) => ({ key: v.id, id: v.id, size: v.size, color: v.color ?? "", sku: v.sku, stock: v.stock })) ?? [],
  );

  // After a successful save, adopt the saved variant rows (new rows now have database ids).
  const [syncedAt, setSyncedAt] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== syncedAt && state.variants) {
    setSyncedAt(state.savedAt);
    setVariants(state.variants.map((v) => ({ key: v.id, id: v.id, size: v.size, color: v.color ?? "", sku: v.sku, stock: v.stock })));
  }

  const set = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));

  const addSizes = (sizes: readonly string[]) =>
    setVariants((rows) => {
      const existing = new Set(rows.map((r) => `${r.size}|${r.color}`));
      const additions = sizes
        .filter((size) => !existing.has(`${size}|`))
        .map((size) => ({ key: newKey(), size, color: "", sku: "", stock: 0 }));
      return [...rows, ...additions];
    });

  const updateVariant = (key: string, patch: Partial<VariantRow>) =>
    setVariants((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const moveImage = (index: number, delta: number) =>
    setImages((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const suggestedSlug = slugify(`${values.titleEn}-${values.modelCode}`);
  const totalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

  return (
    <form onSubmit={submitWithoutReset(action)} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images.map((s) => s.trim()).filter(Boolean))} />
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(
          variants.map(({ id, size, color, sku, stock }) => ({ id, size, color, sku, stock: Number(stock) || 0 })),
        )}
      />

      <div className="space-y-6">
        {state.error && (
          <p className="flex items-center gap-2 rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
            <TriangleExclamationPoint className="h-4 w-4" /> {state.error}
          </p>
        )}
        {state.savedAt && !pending && !state.error && (
          <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
            <CircleCheck className="h-4 w-4" /> Product saved. The storefront is updated.
          </p>
        )}

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Basics</h2>
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <Field label="Model code" htmlFor="modelCode" error={errors.modelCode} hint="4 or 5 digits, e.g. 2701 or 92848">
              <Input
                id="modelCode"
                name="modelCode"
                inputMode="numeric"
                maxLength={5}
                pattern="\d{4,5}"
                required
                value={values.modelCode}
                onChange={(e) => setValues((v) => ({ ...v, modelCode: e.target.value.replace(/\D/g, "").slice(0, 5) }))}
                invalid={Boolean(errors.modelCode)}
                className="font-mono tracking-widest"
              />
            </Field>
            <Field label="Category" htmlFor="categoryId" error={errors.categoryId}>
              <Select id="categoryId" name="categoryId" value={values.categoryId} onChange={set("categoryId")} invalid={Boolean(errors.categoryId)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title (English)" htmlFor="titleEn" error={errors.titleEn}>
              <Input id="titleEn" name="titleEn" required value={values.titleEn} onChange={set("titleEn")} invalid={Boolean(errors.titleEn)} />
            </Field>
            <Field label="Title (Arabic)" htmlFor="titleAr" error={errors.titleAr}>
              <Input id="titleAr" name="titleAr" dir="rtl" lang="ar" required value={values.titleAr} onChange={set("titleAr")} invalid={Boolean(errors.titleAr)} />
            </Field>
            <Field label="Description (English)" htmlFor="descriptionEn" error={errors.descriptionEn}>
              <Textarea id="descriptionEn" name="descriptionEn" rows={6} value={values.descriptionEn} onChange={set("descriptionEn")} invalid={Boolean(errors.descriptionEn)} />
            </Field>
            <Field label="Description (Arabic)" htmlFor="descriptionAr" error={errors.descriptionAr}>
              <Textarea id="descriptionAr" name="descriptionAr" dir="rtl" lang="ar" rows={6} value={values.descriptionAr} onChange={set("descriptionAr")} invalid={Boolean(errors.descriptionAr)} />
            </Field>
          </div>
          <Field label="URL slug" htmlFor="slug" error={errors.slug} hint={`Leave empty to use “${suggestedSlug || "title-model"}”`}>
            <Input id="slug" name="slug" value={values.slug} onChange={set("slug")} placeholder={suggestedSlug} invalid={Boolean(errors.slug)} />
          </Field>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Sizes & stock <span className="ms-1 text-sm font-normal text-muted">({totalStock} pieces)</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => addSizes(REGULAR_SIZES)}>
                + S / M / L
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => addSizes(PLUS_SIZES)}>
                + XL / 2XL / 3XL
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setVariants((rows) => [...rows, { key: newKey(), size: "", color: "", sku: "", stock: 0 }])}
              >
                <Plus className="h-4 w-4" /> Row
              </Button>
            </div>
          </div>
          {errors.variants && <p className="text-sm text-danger">{errors.variants}</p>}
          {variants.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
              No sizes yet. Add S / M / L or XL / 2XL / 3XL above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-136 text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="pb-2 text-start font-medium">Size</th>
                    <th className="pb-2 text-start font-medium">Colour (optional)</th>
                    <th className="pb-2 text-start font-medium">SKU (auto if empty)</th>
                    <th className="pb-2 text-start font-medium">Stock</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody>
                  {variants.map((row) => (
                    <tr key={row.key}>
                      <td className="py-1 pe-2">
                        <Input
                          aria-label="Size"
                          value={row.size}
                          onChange={(e) => updateVariant(row.key, { size: e.target.value.toUpperCase() })}
                          className="w-20 max-w-20 uppercase"
                          required
                        />
                      </td>
                      <td className="py-1 pe-2">
                        <Input aria-label="Colour" value={row.color} onChange={(e) => updateVariant(row.key, { color: e.target.value })} />
                      </td>
                      <td className="py-1 pe-2">
                        <Input
                          aria-label="SKU"
                          value={row.sku}
                          placeholder={values.modelCode && row.size ? `ARZ-${values.modelCode}-${row.size}` : ""}
                          onChange={(e) => updateVariant(row.key, { sku: e.target.value.toUpperCase() })}
                          className="font-mono text-xs"
                        />
                      </td>
                      <td className="py-1 pe-2">
                        <Input
                          aria-label="Stock"
                          type="number"
                          min={0}
                          value={row.stock}
                          onChange={(e) => updateVariant(row.key, { stock: Math.max(0, Number(e.target.value) || 0) })}
                          className={cn("w-24 max-w-24", row.stock === 0 && "text-danger")}
                        />
                      </td>
                      <td className="py-1 text-end">
                        <button
                          type="button"
                          onClick={() => setVariants((rows) => rows.filter((r) => r.key !== row.key))}
                          className="rounded-md p-2 text-muted hover:bg-sand hover:text-danger"
                          aria-label={`Remove size ${row.size}`}
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Images</h2>
            <Button type="button" size="sm" variant="secondary" onClick={() => setImages((list) => [...list, ""])} disabled={images.length >= 12}>
              <Plus className="h-4 w-4" /> Image URL
            </Button>
          </div>
          <p className="text-xs text-muted">
            Paste image URLs (https://… e.g. Cloudinary) or paths under /public (e.g. /images/products/92841-1.svg). The first image is the
            main photo; the second shows on hover.
          </p>
          {errors.images && <p className="text-sm text-danger">{errors.images}</p>}
          <ul className="space-y-3">
            {images.map((src, index) => (
              <li key={index} className="flex items-center gap-3">
                <div className="relative aspect-3/4 w-12 shrink-0 overflow-hidden rounded-md bg-sand">
                  {src.trim() && (src.startsWith("/") || src.startsWith("https://")) ? (
                    <ProductImage src={src.trim()} alt="" fill sizes="48px" className="object-cover" />
                  ) : null}
                </div>
                <Input
                  aria-label={`Image ${index + 1} URL`}
                  value={src}
                  placeholder="https://res.cloudinary.com/…/photo.jpg"
                  onChange={(e) => setImages((list) => list.map((s, i) => (i === index ? e.target.value : s)))}
                />
                <div className="flex shrink-0">
                  <button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0} className="rounded-md p-2 text-muted hover:bg-sand disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(index, 1)}
                    disabled={index === images.length - 1}
                    className="rounded-md p-2 text-muted hover:bg-sand disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages((list) => (list.length > 1 ? list.filter((_, i) => i !== index) : [""]))}
                    className="rounded-md p-2 text-muted hover:bg-sand hover:text-danger"
                    aria-label="Remove image"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Pricing (EGP)</h2>
          <Field label="Price" htmlFor="price" error={errors.price}>
            <Input id="price" name="price" type="number" min={1} step={1} required value={values.price} onChange={set("price")} invalid={Boolean(errors.price)} />
          </Field>
          <Field label="Compare-at price" htmlFor="compareAtPrice" error={errors.compareAtPrice} hint="Optional. Shows a sale badge when higher than the price.">
            <Input
              id="compareAtPrice"
              name="compareAtPrice"
              type="number"
              min={0}
              step={1}
              value={values.compareAtPrice}
              onChange={set("compareAtPrice")}
              invalid={Boolean(errors.compareAtPrice)}
            />
          </Field>
        </section>

        <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Visibility</h2>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="isActive"
              checked={values.isActive}
              onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Active — visible in the store
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="isFeatured"
              checked={values.isFeatured}
              onChange={(e) => setValues((v) => ({ ...v, isFeatured: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Featured on the home page
          </label>
        </section>

        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {product ? "Save changes" : "Create product"}
        </Button>
      </aside>
    </form>
  );
}
