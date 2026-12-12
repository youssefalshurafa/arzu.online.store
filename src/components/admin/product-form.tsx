"use client";

import { actionFormProps } from "@/lib/submit-without-reset";
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, CircleCheck, Link2, Link2Off, Plus, Trash, TriangleExclamationPoint } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/actions/admin/products";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ProductImage } from "@/components/store/product-image";
import { PLUS_SIZES, REGULAR_SIZES } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { cn } from "@/lib/utils";

/** `stockGroup`: sizes with the same value are one physical piece and share one stock count. */
type VariantRow = { key: string; id?: string; size: string; color: string; sku: string; stock: number; stockGroup: string | null };
type SavedVariant = { id: string; size: string; color: string | null; sku: string; stock: number; stockGroup: string | null };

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
  variants: SavedVariant[];
};

type ProductFormProps = {
  categories: { id: string; nameEn: string }[];
  product?: ProductFormProduct;
};

let rowCounter = 0;
const newKey = () => `row-${++rowCounter}`;
const newGroupId = () => `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const toRow = (v: SavedVariant): VariantRow => ({
  key: v.id,
  id: v.id,
  size: v.size,
  color: v.color ?? "",
  sku: v.sku,
  stock: v.stock,
  stockGroup: v.stockGroup,
});

/** A linked group needs two or more sizes: a size left alone in its group gets unlinked. */
function tidyGroups(rows: VariantRow[]): VariantRow[] {
  const sizes = new Map<string, number>();
  for (const row of rows) if (row.stockGroup) sizes.set(row.stockGroup, (sizes.get(row.stockGroup) ?? 0) + 1);
  return rows.map((row) => (row.stockGroup && (sizes.get(row.stockGroup) ?? 0) < 2 ? { ...row, stockGroup: null } : row));
}

// One colour per linked group, so several groups (e.g. S+M and XL+2XL) are easy to tell apart.
const GROUP_STYLES = [
  { bar: "border-s-rose", badge: "bg-rose-soft text-rose-dark ring-rose/30" },
  { bar: "border-s-sky-400", badge: "bg-sky-50 text-sky-800 ring-sky-200" },
  { bar: "border-s-amber-400", badge: "bg-amber-50 text-amber-800 ring-amber-200" },
  { bar: "border-s-emerald-400", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
];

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
  const [variants, setVariants] = useState<VariantRow[]>(product?.variants.map(toRow) ?? []);
  // Rows ticked for linking, and the "which count?" question when their counts differ.
  const [selected, setSelected] = useState<string[]>([]);
  const [linkPrompt, setLinkPrompt] = useState<{ keys: string[]; stock: number } | null>(null);

  // After a successful save, adopt the saved variant rows (new rows now have database ids).
  const [syncedAt, setSyncedAt] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== syncedAt && state.variants) {
    setSyncedAt(state.savedAt);
    setVariants(state.variants.map(toRow));
    setSelected([]);
    setLinkPrompt(null);
  }

  const set = (field: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: event.target.value }));

  const addSizes = (sizes: readonly string[]) =>
    setVariants((rows) => {
      const existing = new Set(rows.map((r) => `${r.size}|${r.color}`));
      const additions = sizes
        .filter((size) => !existing.has(`${size}|`))
        .map((size) => ({ key: newKey(), size, color: "", sku: "", stock: 0, stockGroup: null }));
      return [...rows, ...additions];
    });

  const updateVariant = (key: string, patch: Partial<VariantRow>) =>
    setVariants((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  /** Sets the count of a size, and of every size linked to it. */
  const setStock = (target: VariantRow, stock: number) =>
    setVariants((rows) =>
      rows.map((row) => (row.key === target.key || (target.stockGroup && row.stockGroup === target.stockGroup) ? { ...row, stock } : row)),
    );

  /** Gives a size its own count again; it keeps the current number. */
  const unlink = (key: string) => setVariants((rows) => tidyGroups(rows.map((row) => (row.key === key ? { ...row, stockGroup: null } : row))));

  const removeRow = (key: string) => {
    setVariants((rows) => tidyGroups(rows.filter((row) => row.key !== key)));
    setSelected((keys) => keys.filter((k) => k !== key));
    setLinkPrompt(null);
  };

  const toggleSelected = (key: string, checked: boolean) => {
    setSelected((keys) => (checked ? [...keys, key] : keys.filter((k) => k !== key)));
    setLinkPrompt(null);
  };

  // Linking joins the ticked sizes plus every size already linked to one of them.
  const tickedGroups = new Set(variants.filter((row) => selected.includes(row.key) && row.stockGroup).map((row) => row.stockGroup));
  const linkTargets = variants.filter((row) => selected.includes(row.key) || (row.stockGroup && tickedGroups.has(row.stockGroup)));
  const alreadyOneGroup = Boolean(linkTargets[0]?.stockGroup) && linkTargets.every((row) => row.stockGroup === linkTargets[0].stockGroup);
  const canLink = linkTargets.length >= 2 && !alreadyOneGroup;
  const sizeList = (rows: VariantRow[]) => rows.map((row) => row.size || "?").join(" + ");

  const applyLink = (keys: string[], stock: number) => {
    const group = newGroupId();
    setVariants((rows) => tidyGroups(rows.map((row) => (keys.includes(row.key) ? { ...row, stockGroup: group, stock } : row))));
    setSelected([]);
    setLinkPrompt(null);
  };

  const startLink = () => {
    const counts = [...new Set(linkTargets.map((row) => row.stock))];
    const keys = linkTargets.map((row) => row.key);
    if (counts.length === 1) applyLink(keys, counts[0]);
    else setLinkPrompt({ keys, stock: Math.min(...counts) });
  };

  const groupOrder = [...new Set(variants.map((row) => row.stockGroup).filter((g): g is string => Boolean(g)))];

  const moveImage = (index: number, delta: number) =>
    setImages((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const suggestedSlug = slugify(`${values.titleEn}-${values.modelCode}`);
  // Linked sizes are one piece: count each group once.
  const totalStock = [...new Map(variants.map((v) => [v.stockGroup ?? v.key, Number(v.stock) || 0])).values()].reduce((a, b) => a + b, 0);

  return (
    <form {...actionFormProps(action)} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images.map((s) => s.trim()).filter(Boolean))} />
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(
          variants.map(({ id, size, color, sku, stock, stockGroup }) => ({ id, size, color, sku, stock: Number(stock) || 0, stockGroup })),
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
                onClick={() => setVariants((rows) => [...rows, { key: newKey(), size: "", color: "", sku: "", stock: 0, stockGroup: null }])}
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
            <>
              {linkPrompt ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-sand/60 px-3 py-2 text-sm" role="group" aria-label="Shared stock count">
                  <span>
                    These sizes have different counts (
                    {variants
                      .filter((row) => linkPrompt.keys.includes(row.key))
                      .map((row) => `${row.size || "?"}: ${row.stock}`)
                      .join(", ")}
                    ). How many pieces are in stock for all of them together?
                  </span>
                  <Input
                    type="number"
                    min={0}
                    aria-label="Shared stock"
                    value={linkPrompt.stock}
                    onChange={(e) => setLinkPrompt({ ...linkPrompt, stock: Math.max(0, Number(e.target.value) || 0) })}
                    onKeyDown={(e) => {
                      // Enter links the sizes instead of submitting the whole product form.
                      if (e.key === "Enter") {
                        e.preventDefault();
                        applyLink(linkPrompt.keys, linkPrompt.stock);
                      }
                    }}
                    className="h-9 w-24 max-w-24"
                    autoFocus
                  />
                  <Button type="button" size="sm" onClick={() => applyLink(linkPrompt.keys, linkPrompt.stock)}>
                    <Link2 className="h-4 w-4" /> Link sizes
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setLinkPrompt(null)}>
                    Cancel
                  </Button>
                </div>
              ) : selected.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-sand/60 px-3 py-2 text-sm">
                  {canLink ? (
                    <Button type="button" size="sm" onClick={startLink}>
                      <Link2 className="h-4 w-4" /> Link {sizeList(linkTargets)} — one piece, shared stock
                    </Button>
                  ) : (
                    <span className="text-muted">
                      {alreadyOneGroup ? "These sizes are already linked." : "Tick at least two sizes to link them."}
                    </span>
                  )}
                  <Button type="button" size="sm" variant="ghost" onClick={() => setSelected([])}>
                    Clear
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Is one physical piece sold as two sizes (e.g. S and M)? Tick those sizes and link them: customers still choose each size,
                  but they share one stock count.
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-152 text-sm">
                  <thead className="text-xs uppercase tracking-wider text-muted">
                    <tr>
                      <th className="w-10 pb-2 ps-3 text-start font-medium">
                        <span className="sr-only">Select to link</span>
                      </th>
                      <th className="pb-2 text-start font-medium">Size</th>
                      <th className="pb-2 text-start font-medium">Colour (optional)</th>
                      <th className="pb-2 text-start font-medium">SKU (auto if empty)</th>
                      <th className="pb-2 text-start font-medium">Stock</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {variants.map((row) => {
                      const groupIndex = row.stockGroup ? groupOrder.indexOf(row.stockGroup) : -1;
                      const style = groupIndex >= 0 ? GROUP_STYLES[groupIndex % GROUP_STYLES.length] : null;
                      const members = row.stockGroup ? variants.filter((r) => r.stockGroup === row.stockGroup) : [];
                      // The group's one shared number is edited on its first size.
                      const showsStock = !row.stockGroup || members[0]?.key === row.key;
                      return (
                        <tr key={row.key} className={cn(style && "bg-sand/30")}>
                          <td className={cn("border-s-4 py-1 ps-2 pe-2", style ? style.bar : "border-s-transparent")}>
                            <input
                              type="checkbox"
                              checked={selected.includes(row.key)}
                              onChange={(e) => toggleSelected(row.key, e.target.checked)}
                              aria-label={`Select size ${row.size || "(no size)"} to link`}
                              className="h-4 w-4 accent-ink"
                            />
                          </td>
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
                            {showsStock ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  aria-label={row.stockGroup ? `Shared stock for ${sizeList(members)}` : "Stock"}
                                  type="number"
                                  min={0}
                                  value={row.stock}
                                  onChange={(e) => setStock(row, Math.max(0, Number(e.target.value) || 0))}
                                  className={cn("w-24 max-w-24", row.stock === 0 && "text-danger")}
                                />
                                {style && (
                                  <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs ring-1 ring-inset", style.badge)}>
                                    <Link2 className="h-3 w-3" /> {sizeList(members)} shared
                                  </span>
                                )}
                              </div>
                            ) : (
                              style && (
                                <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs ring-1 ring-inset", style.badge)}>
                                  <Link2 className="h-3 w-3" /> Shares stock with {members[0].size || "?"}
                                </span>
                              )
                            )}
                          </td>
                          <td className="whitespace-nowrap py-1 text-end">
                            {row.stockGroup && (
                              <button
                                type="button"
                                onClick={() => unlink(row.key)}
                                className="rounded-md p-2 text-muted hover:bg-sand hover:text-ink"
                                aria-label={`Unlink size ${row.size}`}
                                title="Unlink: this size gets its own stock count (it keeps the current number)"
                              >
                                <Link2Off className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeRow(row.key)}
                              className="rounded-md p-2 text-muted hover:bg-sand hover:text-danger"
                              aria-label={`Remove size ${row.size}`}
                            >
                              <Trash className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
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
