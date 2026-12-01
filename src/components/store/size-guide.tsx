"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { SIZE_CHARTS } from "@/lib/constants";
import type { SizeGuide as SizeGuideType } from "@/generated/prisma/enums";

export function SizeGuideButton({ guide }: { guide: SizeGuideType }) {
  const { dict } = useDictionary();
  const [open, setOpen] = useState(false);
  const rows = SIZE_CHARTS[guide];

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
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.bust}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.waist}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.hips}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{dict.sizeGuide.length}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.size} className="ltr-nums">
                  <td className="px-3 py-2.5 text-start font-semibold">{row.size}</td>
                  <td className="px-3 py-2.5 text-start">{row.bust}</td>
                  <td className="px-3 py-2.5 text-start">{row.waist}</td>
                  <td className="px-3 py-2.5 text-start">{row.hips}</td>
                  <td className="px-3 py-2.5 text-start">{row.length}</td>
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
