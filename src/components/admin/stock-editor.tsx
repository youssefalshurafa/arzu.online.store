"use client";

import { submitWithoutReset } from "@/lib/submit-without-reset";
import { useActionState } from "react";
import { Check } from "lucide-react";
import { updateVariantStock, type StockFormState } from "@/actions/admin/products";
import { cn } from "@/lib/utils";

/** Inline stock input for one variant (dashboard low-stock list). */
export function StockEditor({ variantId, stock }: { variantId: string; stock: number }) {
  const [state, action, pending] = useActionState(updateVariantStock.bind(null, variantId), {} as StockFormState);
  return (
    <form onSubmit={submitWithoutReset(action)} className="flex items-center gap-2">
      <input
        name="stock"
        type="number"
        min={0}
        defaultValue={stock}
        key={stock}
        aria-label="Stock"
        className={cn(
          "h-8 w-20 rounded-md border bg-surface px-2 text-sm focus:border-ink focus:outline-none",
          state.error ? "border-danger" : "border-line",
        )}
      />
      <button
        type="submit"
        disabled={pending}
        className="h-8 rounded-md bg-ink px-3 text-xs font-medium text-white hover:bg-ink-soft disabled:opacity-50"
      >
        {pending ? "…" : "Save"}
      </button>
      {state.savedAt && !pending && !state.error && <Check className="h-4 w-4 text-success" aria-label="Saved" />}
      {state.error && <span className="text-xs text-danger">{state.error}</span>}
    </form>
  );
}
