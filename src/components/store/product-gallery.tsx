"use client";

import { useState, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { ProductImage } from "./product-image";
import { Modal } from "@/components/ui/modal";
import { useDictionary } from "@/components/providers/dictionary-provider";
import { t } from "@/lib/i18n/interpolate";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const { dict } = useDictionary();
  const list = images.length ? images : [""];
  const [active, setActive] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);

  const go = (delta: number) => setActive((i) => (i + delta + list.length) % list.length);

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto p-1 md:w-20 md:flex-col md:overflow-visible md:p-0" aria-label={title}>
          {list.map((src, index) => (
            <li key={`${src}-${index}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={t(dict.product.image, { index: index + 1 })}
                aria-current={index === active}
                className={cn(
                  "relative block aspect-3/4 w-16 overflow-hidden rounded-lg bg-sand ring-offset-2 transition md:w-20",
                  index === active ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100",
                )}
              >
                <ProductImage src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative flex-1">
        <div
          className="group relative aspect-3/4 cursor-zoom-in overflow-hidden rounded-2xl bg-sand"
          onMouseMove={onMove}
          onMouseLeave={() => setZoomOrigin(null)}
          onClick={() => setLightbox(true)}
        >
          <ProductImage
            src={list[active]}
            alt={title}
            fill
            preload
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover transition-transform duration-200 ease-out"
            style={zoomOrigin ? { transform: "scale(1.9)", transformOrigin: zoomOrigin } : undefined}
          />
          <span className="pointer-events-none absolute inset-e-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm">
            <ZoomIn className="h-4 w-4" aria-hidden />
            <span className="sr-only">{dict.product.zoom}</span>
          </span>
        </div>

        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute inset-s-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 shadow-sm md:hidden"
              aria-label={dict.shop.previous}
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute inset-e-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 shadow-sm md:hidden"
              aria-label={dict.shop.next}
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>

      <Modal open={lightbox} onClose={() => setLightbox(false)} title={title} closeLabel={dict.nav.close} className="max-w-3xl">
        <div className="relative mx-auto aspect-3/4 w-full max-w-xl overflow-hidden rounded-xl bg-sand">
          <ProductImage src={list[active]} alt={title} fill sizes="(min-width: 768px) 576px, 100vw" className="object-contain" />
        </div>
        {list.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" onClick={() => go(-1)} className="rounded-full border border-line p-2 hover:bg-sand" aria-label={dict.shop.previous}>
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <span className="ltr-nums text-sm text-muted">
              {active + 1} / {list.length}
            </span>
            <button type="button" onClick={() => go(1)} className="rounded-full border border-line p-2 hover:bg-sand" aria-label={dict.shop.next}>
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
