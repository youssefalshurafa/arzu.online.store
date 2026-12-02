"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { SIZE_CHARTS } from "@/lib/constants";
import type { SizeGuide as SizeGuideType } from "@/generated/prisma/enums";

/** "Size guide" link + modal. Shows the rows for the product's own sizes when known. */
export function SizeGuideButton({ guide, sizes = [] }: { guide: SizeGuideType; sizes?: string[] }) {
  const { dict } = useDictionary();
  const [open, setOpen] = useState(false);
  const chart = SIZE_CHARTS[guide];
  if (chart.length === 0) return null;

  const own = chart.filter((row) => sizes.includes(row.size));
  const rows = own.length > 0 ? own : chart;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
      >
        <Ruler className="h-4 w-4" aria-hidden /> {dict.product.sizeGuide}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={dict.sizeGuide.title} closeLabel={dict.nav.close}>
        <p className="text-sm text-muted">{dict.sizeGuide.intro}</p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-sand text-xs uppercase tracking-wider text-ink-soft">
              <tr>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.size}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.chest}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.topLength}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.pantsLength}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.size} className="ltr-nums">
                  <td className="px-3 py-2.5 text-start font-semibold">{row.size}</td>
                  <td className="px-3 py-2.5 text-start">{row.chest}</td>
                  <td className="px-3 py-2.5 text-start">{row.topLength}</td>
                  <td className="px-3 py-2.5 text-start">{row.pantsLength}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">{dict.sizeGuide.howToMeasure}</p>
      </Modal>
    </>
  );
}
