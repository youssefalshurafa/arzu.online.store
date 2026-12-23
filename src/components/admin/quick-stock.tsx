"use client";

import { useRef, useState, useTransition } from "react";
import { Link2, Minus, PackageMinus, PackagePlus, Plus, Search, Undo2, X } from "lucide-react";
import { adjustStock, type StockAdjustment, type StockChange } from "@/actions/admin/stock";
import type { QuickStockProduct } from "@/lib/data/admin";
import { ADMIN_STOCK_VIEW_COOKIE } from "@/lib/constants";
import { ViewToggle, type View } from "@/components/admin/view-toggle";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = StockAdjustment["mode"];
type Line = StockAdjustment["lines"][number];
type Done = { id: number; mode: Mode; lines: Line[]; changes: StockChange[]; undone?: StockChange[] };

const MAX_PIECES = 1000;
/** Products listed before anything is typed, or for a broad search. */
const LIST_LIMIT = 24;
/** The grid is for finding a model by its photo, so it shows more. */
const GRID_LIMIT = 60;
/** Recent changes that can still be undone from this tab. */
const HISTORY_SIZE = 5;

const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

function matchProducts(products: QuickStockProduct[], query: string) {
  const code = query.trim().replace(/^#/, "").toLowerCase();
  if (!code) return { matches: products, exact: undefined };
  const matches = products.filter(
    (p) =>
      p.modelCode.toLowerCase().startsWith(code) ||
      p.titleEn.toLowerCase().includes(code) ||
      p.titleAr.includes(query.trim()),
  );
  return { matches, exact: products.find((p) => p.modelCode.toLowerCase() === code) };
}

/** "#2701 S/M ×1 → 8 left, L ×2 → 3 left" */
function summary(changes: StockChange[], verb: "left" | "now") {
  const byModel = new Map<string, string[]>();
  for (const change of changes) {
    const part = `${change.sizes} ×${change.quantity} → ${verb === "left" ? `${change.stock} left` : `now ${change.stock}`}`;
    byModel.set(change.modelCode, [...(byModel.get(change.modelCode) ?? []), part]);
  }
  return [...byModel].map(([code, parts]) => `#${code} ${parts.join(", ")}`).join(" · ");
}

/**
 * Records stock that changes outside the website: pick a model, set how many pieces of
 * each size were sold (or received) and save. Counts come from the page and are refreshed
 * by the action, so they stay in step with website orders.
 */
export function QuickStock({
  products,
  lowStockThreshold,
  initialView,
}: {
  products: QuickStockProduct[];
  lowStockThreshold: number;
  initialView: View;
}) {
  const [mode, setMode] = useState<Mode>("sell");
  const [view, setView] = useState<View>(initialView);
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<{ productId: string; values: Record<string, number> }>({ productId: "", values: {} });
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Done[]>([]);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const { matches, exact } = matchProducts(products, query);
  const typed = query.trim() !== "";
  const limit = view === "grid" ? GRID_LIMIT : LIST_LIMIT;
  const selected =
    products.find((p) => p.id === pickedId) ?? exact ?? (typed && matches.length === 1 ? matches[0] : undefined);

  const values = selected && quantities.productId === selected.id ? quantities.values : {};
  const lines: Line[] = selected
    ? selected.entries.filter((e) => (values[e.key] ?? 0) > 0).map((e) => ({ variantId: e.variantId, quantity: values[e.key] }))
    : [];
  const total = lines.reduce((sum, line) => sum + line.quantity, 0);
  const short = mode === "sell" && selected ? selected.entries.find((e) => (values[e.key] ?? 0) > e.stock) : undefined;

  function setQuantity(key: string, quantity: number) {
    if (!selected) return;
    const clamped = Math.max(0, Math.min(MAX_PIECES, Number.isFinite(quantity) ? Math.trunc(quantity) : 0));
    setQuantities({ productId: selected.id, values: { ...values, [key]: clamped } });
    setError(null);
  }

  function search(value: string) {
    setQuery(value);
    setPickedId(null);
    setError(null);
  }

  function clear() {
    search("");
    searchRef.current?.focus();
  }

  function record() {
    if (!lines.length || short) return;
    setError(null);
    startTransition(async () => {
      const result = await adjustStock({ mode, lines });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setHistory((h) => [{ id: Date.now(), mode, lines, changes: result.changes }, ...h].slice(0, HISTORY_SIZE));
      setQuantities({ productId: "", values: {} });
      clear();
    });
  }

  function undo(done: Done) {
    setError(null);
    startTransition(async () => {
      const result = await adjustStock({ mode: done.mode === "sell" ? "restock" : "sell", lines: done.lines });
      if (!result.ok) {
        setError(`Couldn't undo: ${result.error}`);
        return;
      }
      setHistory((h) => h.map((d) => (d.id === done.id ? { ...d, undone: result.changes } : d)));
    });
  }

  // Right under the search after saving (where the eye is), below the card while one is open.
  const recent = history.length > 0 && (
    <section aria-label="Recent changes">
      <h2 className="mb-2 text-sm font-semibold">Just recorded</h2>
      <ul className="grid grid-cols-1 gap-2">
        {history.map((done) => (
          <li key={done.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm" role="status">
            <div className="min-w-0 flex-1">
              <p className={cn(done.undone && "text-muted line-through")}>
                <b>{done.mode === "sell" ? "Sold" : "Received"}</b> {summary(done.changes, done.mode === "sell" ? "left" : "now")}
              </p>
              {done.undone && <p className="mt-0.5 text-xs text-muted">Undone · {summary(done.undone, "now")}</p>}
            </div>
            {!done.undone && (
              <button type="button" onClick={() => undo(done)} disabled={pending} className={buttonClasses("outline", "sm", "shrink-0")}>
                <Undo2 className="h-4 w-4" /> Undo
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-sand p-1" role="group" aria-label="What happened?">
        {(
          [
            { value: "sell", label: "Sold (−)", icon: PackageMinus },
            { value: "restock", label: "Received (+)", icon: PackagePlus },
          ] as const
        ).map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => {
              setMode(value);
              setError(null);
            }}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors",
              mode === value ? (value === "sell" ? "bg-ink text-white" : "bg-success text-white") : "text-ink-soft hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          ref={searchRef}
          type="text"
          enterKeyHint="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Model code or name, e.g. 2701"
          aria-label="Find a product"
          autoFocus
          autoComplete="off"
          className="h-13 w-full rounded-2xl border border-line bg-surface ps-12 pe-12 text-lg focus:border-ink focus:outline-none"
        />
        {typed && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute end-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      {!selected && recent}

      {selected ? (
        <section className="rounded-2xl border border-line bg-surface p-4" aria-label={`#${selected.modelCode}`}>
          <div className="flex items-center gap-3">
            <div className="relative aspect-3/4 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
              <ProductImage src={selected.image} alt="" fill sizes="56px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">
                #{selected.modelCode}
                {!selected.isActive && <span className="ms-2 rounded-full bg-sand px-2 py-0.5 text-xs font-normal text-muted">Hidden</span>}
              </p>
              <p className="truncate text-sm text-muted">{selected.titleEn}</p>
            </div>
            {pickedId && (
              <button type="button" onClick={clear} className={buttonClasses("ghost", "sm")}>
                Change
              </button>
            )}
          </div>

          {selected.entries.length === 0 ? (
            <p className="mt-4 text-sm text-muted">This product has no sizes yet. Add them in Products first.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {selected.entries.map((entry) => {
                const quantity = values[entry.key] ?? 0;
                const over = mode === "sell" && quantity > entry.stock;
                const soldOut = mode === "sell" && entry.stock === 0;
                return (
                  <li key={entry.key} className="flex items-center gap-3 py-2.5" data-entry={entry.label}>
                    <div className="min-w-0 flex-1">
                      <p className={cn("flex items-center gap-1.5 font-semibold", soldOut && "text-muted")}>
                        {entry.label}
                        {entry.linked && <Link2 className="h-4 w-4 text-muted" aria-label="Linked sizes, one shared count" />}
                      </p>
                      <p
                        className={cn(
                          "text-xs",
                          over || entry.stock === 0 ? "text-danger" : entry.stock <= lowStockThreshold ? "text-amber-700" : "text-muted",
                        )}
                      >
                        {over ? `Only ${entry.stock} left` : `${entry.stock} in stock`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuantity(entry.key, quantity - 1)}
                        disabled={quantity === 0}
                        aria-label={`One less ${entry.label}`}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-ink disabled:opacity-30"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={MAX_PIECES}
                        value={quantity || ""}
                        placeholder="0"
                        onChange={(e) => setQuantity(entry.key, e.target.valueAsNumber)}
                        onFocus={(e) => e.target.select()}
                        aria-label={`Pieces of ${entry.label}`}
                        className={cn(
                          "h-11 w-16 rounded-xl border bg-surface text-center text-lg font-semibold focus:outline-none",
                          over ? "border-danger text-danger" : "border-line focus:border-ink",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity(entry.key, quantity + 1)}
                        disabled={soldOut || quantity >= MAX_PIECES || (mode === "sell" && quantity >= entry.stock)}
                        aria-label={`One more ${entry.label}`}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-ink disabled:opacity-30"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={record}
            disabled={pending || total === 0 || Boolean(short)}
            className={buttonClasses(
              "primary",
              "lg",
              cn("mt-4 w-full", mode === "restock" && "bg-success! hover:bg-success/90! disabled:bg-success/40!"),
            )}
          >
            {pending
              ? "Saving…"
              : short
                ? `Only ${short.stock} left of ${short.label}`
                : total === 0
                  ? mode === "sell"
                    ? "Choose the sizes sold"
                    : "Choose the sizes received"
                  : mode === "sell"
                    ? `Record sale · ${pieces(total)}`
                    : `Add to stock · ${pieces(total)}`}
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-2" aria-label="Products">
          <ViewToggle view={view} cookie={ADMIN_STOCK_VIEW_COOKIE} onChange={setView} ariaLabel="Products view" />
          {matches.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No product matches “{query.trim()}”.</p>
          ) : view === "grid" ? (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {matches.slice(0, limit).map((product) => (
                <li key={product.id}>
                  <button type="button" onClick={() => setPickedId(product.id)} className="group block w-full" title={product.titleEn}>
                    <span
                      className={cn(
                        "relative block aspect-3/4 overflow-hidden rounded-xl bg-sand ring-1 ring-line transition group-hover:ring-ink",
                        !product.isActive && "opacity-60",
                      )}
                    >
                      <ProductImage
                        src={product.image}
                        alt={product.titleEn}
                        fill
                        sizes="(min-width: 640px) 160px, 33vw"
                        className="object-cover"
                      />
                      {!product.isActive && (
                        <span className="absolute start-1.5 top-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] text-white">Hidden</span>
                      )}
                    </span>
                    <span className="mt-1.5 block text-center text-sm font-medium group-hover:underline">#{product.modelCode}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {matches.slice(0, limit).map((product) => {
                const inStock = product.entries.reduce((sum, e) => sum + e.stock, 0);
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => setPickedId(product.id)}
                      className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-2 text-start hover:border-ink"
                    >
                      <div className="relative aspect-3/4 w-10 shrink-0 overflow-hidden rounded-md bg-sand">
                        <ProductImage src={product.image} alt="" fill sizes="40px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          #{product.modelCode}
                          {!product.isActive && <span className="ms-2 text-xs font-normal text-muted">Hidden</span>}
                        </p>
                        <p className="truncate text-xs text-muted">{product.titleEn}</p>
                      </div>
                      <span className="shrink-0 pe-1 text-xs text-muted">{inStock} pcs</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {matches.length > limit && (
            <p className="text-center text-xs text-muted">{matches.length - limit} more — type a model code to narrow it down.</p>
          )}
        </section>
      )}

      {selected && recent}
    </div>
  );
}
