"use client";

import { actionFormProps } from "@/lib/submit-without-reset";
import { useActionState, useState, type ReactNode } from "react";
import { Check, Trash } from "lucide-react";
import { deleteCategory, saveCategory, saveShippingSettings, updateShippingZone, type SimpleFormState } from "@/actions/admin/settings";
import type { ShippingSettings } from "@/lib/shipping-settings";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const empty: SimpleFormState = {};

function Saved({ state, pending }: { state: SimpleFormState; pending: boolean }) {
  if (pending) return null;
  if (state.error) return <span className="text-xs text-danger">{state.error}</span>;
  if (state.savedAt) return <Check className="h-4 w-4 text-success" aria-label="Saved" />;
  return null;
}

type Zone = {
  id: string;
  governorateEn: string;
  governorateAr: string;
  shippingFee: number;
  estimatedDays: string;
  isActive: boolean;
  orderCount: number;
};

export function ShippingZoneRow({ zone, feeInactive = false }: { zone: Zone; feeInactive?: boolean }) {
  const [state, action, pending] = useActionState(updateShippingZone, empty);
  const [values, setValues] = useState({ fee: String(zone.shippingFee), days: zone.estimatedDays, active: zone.isActive });
  const dirty = values.fee !== String(zone.shippingFee) || values.days !== zone.estimatedDays || values.active !== zone.isActive;

  return (
    <tr className={cn("border-b border-line last:border-0", !values.active && "opacity-60")}>
      <td className="px-4 py-2.5">
        <p className="font-medium">{zone.governorateEn}</p>
        <p className="text-xs text-muted" dir="rtl">
          {zone.governorateAr}
        </p>
      </td>
      <td className="px-4 py-2.5" colSpan={4}>
        <form {...actionFormProps(action)} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="id" value={zone.id} />
          <label className="flex items-center gap-2 text-xs text-muted">
            EGP
            <Input
              name="shippingFee"
              type="number"
              min={0}
              value={values.fee}
              onChange={(e) => setValues((v) => ({ ...v, fee: e.target.value }))}
              className={cn("h-9 w-24 max-w-24", feeInactive && "opacity-50")}
              title={feeInactive ? "Not used while the fixed shipping rate is on" : undefined}
              aria-label={`Shipping fee for ${zone.governorateEn}`}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-muted">
            Days
            <Input
              name="estimatedDays"
              value={values.days}
              onChange={(e) => setValues((v) => ({ ...v, days: e.target.value }))}
              className="h-9 w-20 max-w-20"
              aria-label={`Estimated days for ${zone.governorateEn}`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isActive"
              checked={values.active}
              onChange={(e) => setValues((v) => ({ ...v, active: e.target.checked }))}
              className="h-4 w-4 accent-ink"
            />
            Deliver
          </label>
          <Button type="submit" size="sm" variant={dirty ? "primary" : "outline"} loading={pending} disabled={!dirty && !pending}>
            Save
          </Button>
          <Saved state={state} pending={pending} />
          <span className="ms-auto text-xs text-muted">{zone.orderCount} orders</span>
        </form>
      </td>
    </tr>
  );
}

type CategoryValues = {
  id?: string;
  nameEn: string;
  nameAr: string;
  slug: string;
  sizeGuide: "WOMEN_PLUS" | "KIDS";
  sortOrder: number;
  /** "" = top level */
  parentId: string;
};

const emptyCategory: CategoryValues = { nameEn: "", nameAr: "", slug: "", sizeGuide: "WOMEN_PLUS", sortOrder: 0, parentId: "" };

export function CategoryForm({
  category,
  parents,
  productCount = 0,
  subcategoryCount = 0,
}: {
  category?: CategoryValues;
  /** Top-level categories this one can be placed under. */
  parents: { id: string; nameEn: string }[];
  productCount?: number;
  subcategoryCount?: number;
}) {
  const [state, action, pending] = useActionState(saveCategory, empty);
  const [deleteState, deleteAction, deleting] = useActionState(
    category?.id ? deleteCategory.bind(null, category.id) : async () => empty,
    empty,
  );
  const [values, setValues] = useState<CategoryValues>(category ?? emptyCategory);
  const errors = state.fieldErrors ?? {};
  const set = (field: keyof CategoryValues) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));

  // The "add" form clears itself after a successful save.
  const [lastSaved, setLastSaved] = useState<number | undefined>(undefined);
  if (!category && state.savedAt && state.savedAt !== lastSaved) {
    setLastSaved(state.savedAt);
    setValues(emptyCategory);
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <form
        {...actionFormProps(action)}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_10rem_10rem_5rem_auto] xl:items-end"
      >
        {category?.id && <input type="hidden" name="id" value={category.id} />}
        <label className="space-y-1 text-xs text-muted">
          Name (English)
          <Input name="nameEn" value={values.nameEn} onChange={set("nameEn")} required invalid={Boolean(errors.nameEn)} />
        </label>
        <label className="space-y-1 text-xs text-muted">
          Name (Arabic)
          <Input name="nameAr" dir="rtl" value={values.nameAr} onChange={set("nameAr")} required invalid={Boolean(errors.nameAr)} />
        </label>
        <label className="space-y-1 text-xs text-muted">
          Slug
          <Input name="slug" value={values.slug} onChange={set("slug")} placeholder="auto from English name" invalid={Boolean(errors.slug)} />
        </label>
        <label className="space-y-1 text-xs text-muted">
          Parent
          {/* A category with subcategories stays top-level (one level of nesting). */}
          <Select
            name="parentId"
            value={values.parentId}
            onChange={set("parentId")}
            disabled={subcategoryCount > 0}
            title={subcategoryCount > 0 ? "Has subcategories, so it stays top-level" : undefined}
            invalid={Boolean(errors.parentId)}
          >
            <option value="">None (top level)</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameEn}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs text-muted">
          Size guide
          <Select name="sizeGuide" value={values.sizeGuide} onChange={set("sizeGuide")}>
            <option value="WOMEN_PLUS">Women (S–3XL)</option>
            <option value="KIDS">Kids (no chart yet)</option>
          </Select>
        </label>
        <label className="space-y-1 text-xs text-muted">
          Order
          <Input name="sortOrder" type="number" min={0} value={values.sortOrder} onChange={set("sortOrder")} />
        </label>
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" className="h-10" loading={pending}>
            {category ? "Save" : "Add category"}
          </Button>
          <Saved state={state} pending={pending} />
        </div>
      </form>
      {(Object.keys(errors).length > 0 || category?.id) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-danger">{Object.values(errors).join(" · ")}</span>
          {category?.id && (
            <form action={deleteAction} className="flex items-center gap-2">
              <span className="text-muted">
                {productCount} products{subcategoryCount > 0 ? ` · ${subcategoryCount} subcategories` : ""}
              </span>
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted hover:bg-sand hover:text-danger disabled:opacity-50"
                onClick={(e) => {
                  if (!window.confirm("Delete this category?")) e.preventDefault();
                }}
              >
                <Trash className="h-3.5 w-3.5" /> Delete
              </button>
              {deleteState.error && <span className="text-danger">{deleteState.error}</span>}
            </form>
          )}
        </div>
      )}
    </div>
  );
}

/** Choose between one fixed fee for all of Egypt and each governorate's own fee. */
export function ShippingRateForm({ initial }: { initial: ShippingSettings }) {
  const [state, action, pending] = useActionState(saveShippingSettings, empty);
  const [mode, setMode] = useState(initial.mode);
  const [fee, setFee] = useState(String(initial.flatFee));
  const [saved, setSaved] = useState(initial);
  const [lastSaved, setLastSaved] = useState<number | undefined>(undefined);
  if (state.savedAt && state.savedAt !== lastSaved) {
    setLastSaved(state.savedAt);
    setSaved({ mode, flatFee: Number(fee) || 0 });
  }
  const dirty = mode !== saved.mode || (Number(fee) || 0) !== saved.flatFee;

  const option = (value: ShippingSettings["mode"], title: string, text: string, extra?: ReactNode) => (
    <label
      className={cn(
        "flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors",
        mode === value ? "border-ink bg-canvas" : "border-line hover:border-ink/40",
      )}
    >
      <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-ink" />
      <span className="flex-1 space-y-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
        {extra}
      </span>
    </label>
  );

  return (
    <form {...actionFormProps(action)} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
      <div>
        <h2 className="font-semibold">Shipping rate</h2>
        <p className="mt-0.5 text-sm text-muted">How the delivery fee is calculated at checkout. Customers always choose their governorate for the address.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {option(
          "flat",
          "Fixed rate",
          "One delivery fee for every governorate.",
          <span className="flex items-center gap-2 pt-2 text-sm">
            EGP
            <Input
              name="flatFee"
              type="number"
              min={0}
              max={10000}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              onFocus={() => setMode("flat")}
              className="h-9 w-28 max-w-28"
              aria-label="Fixed shipping fee"
            />
            <span className="text-xs text-muted">0 = free shipping</span>
          </span>,
        )}
        {option("zone", "By location", "Each governorate has its own fee, set in the table below.")}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Saved state={state} pending={pending} />
        <Button type="submit" size="sm" variant={dirty ? "primary" : "outline"} loading={pending} disabled={!dirty && !pending}>
          Save shipping rate
        </Button>
      </div>
    </form>
  );
}
