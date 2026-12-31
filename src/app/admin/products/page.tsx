import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Eye, EyeOff, Link2, Pencil, Plus, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminProducts } from "@/lib/data/admin";
import { toggleProductActive, toggleProductFeatured } from "@/actions/admin/products";
import { formatEGP } from "@/lib/format";
import { ADMIN_GRID_PAGE_SIZE, ADMIN_PAGE_SIZE, ADMIN_PRODUCTS_VIEW_COOKIE, LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { stockEntries } from "@/lib/stock";
import { PageHeader, Pagination, tableClasses } from "@/components/admin/ui";
import { ViewToggle } from "@/components/admin/view-toggle";
import { ProductImage } from "@/components/store/product-image";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "low", label: "Low stock" },
] as const;

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status = statusParam === "active" || statusParam === "inactive" || statusParam === "low" ? statusParam : undefined;
  const page = Number(params.page) || 1;
  // ?view= wins (the toggle's links); otherwise the last choice, remembered in a cookie.
  const view =
    params.view === "grid" || params.view === "list"
      ? params.view
      : (await cookies()).get(ADMIN_PRODUCTS_VIEW_COOKIE)?.value === "grid"
        ? "grid"
        : "list";

  const { products, total, pageCount } = await getAdminProducts({
    q: q || undefined,
    status,
    page,
    pageSize: view === "grid" ? ADMIN_GRID_PAGE_SIZE : ADMIN_PAGE_SIZE,
  });

  const href = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const merged = { q, status, view: view === "grid" ? "grid" : undefined, page, ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value !== undefined && value !== "" && !(key === "page" && Number(value) <= 1)) sp.set(key, String(value));
    }
    const qs = sp.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };
  // Product links carry this list's page, filters and search, so "Back to products" returns here.
  const listQuery = href({}).split("?")[1];
  const productHref = (id: string) => `/admin/products/${id}${listQuery ? `?back=${encodeURIComponent(listQuery)}` : ""}`;

  return (
    <>
      <PageHeader
        title="Products"
        description={`${total} products · manage model codes, images, prices and stock per size.`}
        actions={
          <Link href="/admin/products/new" className={buttonClasses("primary", "md")}>
            <Plus className="h-4 w-4" /> New product
          </Link>
        }
      />

      {params.deleted && (
        <p className="mb-4 rounded-xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
          Product deleted.
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form className="flex gap-2" action="/admin/products">
          {status && <input type="hidden" name="status" value={status} />}
          {view === "grid" && <input type="hidden" name="view" value="grid" />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search title or model code"
            className="h-10 w-64 rounded-lg border border-line bg-surface px-3 text-sm focus:border-ink focus:outline-none"
          />
          <button type="submit" className={buttonClasses("outline", "sm", "h-10")}>
            Search
          </button>
        </form>
        <div className="flex flex-wrap gap-1">
          {STATUS_FILTERS.map((filter) => (
            <Link
              key={filter.value}
              href={href({ status: filter.value || undefined, page: 1 })}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm",
                (status ?? "") === filter.value ? "bg-ink text-white" : "bg-surface text-ink-soft ring-1 ring-line hover:ring-ink",
              )}
            >
              {filter.label}
            </Link>
          ))}
        </div>
        <ViewToggle
          view={view}
          cookie={ADMIN_PRODUCTS_VIEW_COOKIE}
          hrefs={{ list: href({ view: "list", page: 1 }), grid: href({ view: "grid", page: 1 }) }}
          ariaLabel="Products view"
        />
      </div>

      {view === "grid" ? (
        products.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface px-4 py-12 text-center text-muted">No products found.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8" aria-label="Products">
            {products.map((product) => (
              <li key={product.id}>
                <Link href={productHref(product.id)} className="group block" title={product.titleEn}>
                  <div
                    className={cn(
                      "relative aspect-3/4 overflow-hidden rounded-xl bg-sand ring-1 ring-line transition group-hover:ring-ink",
                      !product.isActive && "opacity-60",
                    )}
                  >
                    <ProductImage
                      src={product.images[0]}
                      alt={product.titleEn}
                      fill
                      sizes="(min-width: 1280px) 12vw, (min-width: 1024px) 15vw, (min-width: 640px) 22vw, 33vw"
                      className="object-cover"
                    />
                    {!product.isActive && (
                      <span className="absolute start-1.5 top-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] text-white">Hidden</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-center text-sm font-medium group-hover:underline">#{product.modelCode}</p>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
      <div className={tableClasses.wrapper}>
        <table className={tableClasses.table}>
          <thead className={tableClasses.thead}>
            <tr>
              <th className={tableClasses.th}>Product</th>
              <th className={tableClasses.th}>Category</th>
              <th className={tableClasses.th}>Price</th>
              <th className={tableClasses.th}>Stock by size</th>
              <th className={tableClasses.th}>Status</th>
              <th className={tableClasses.th} />
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted">
                  No products found.
                </td>
              </tr>
            )}
            {products.map((product) => (
              <tr key={product.id} className={cn(tableClasses.row, !product.isActive && "opacity-60")}>
                <td className={tableClasses.td}>
                  <div className="flex items-center gap-3">
                    <div className="relative aspect-3/4 w-10 shrink-0 overflow-hidden rounded-md bg-sand">
                      <ProductImage src={product.images[0]} alt="" fill sizes="40px" className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <Link href={productHref(product.id)} className="font-medium hover:underline">
                        #{product.modelCode}
                      </Link>
                      <p className="max-w-60 truncate text-xs text-muted">{product.titleEn}</p>
                    </div>
                  </div>
                </td>
                <td className={tableClasses.td}>
                  {product.category.parent ? `${product.category.parent.nameEn} › ` : ""}
                  {product.category.nameEn}
                </td>
                <td className={tableClasses.td}>
                  {formatEGP(product.price)}
                  {product.compareAtPrice && <p className="text-xs text-muted line-through">{formatEGP(product.compareAtPrice)}</p>}
                </td>
                <td className={tableClasses.td}>
                  <div className="flex flex-wrap gap-1">
                    {stockEntries(product.variants).map((entry) => (
                      <span
                        key={entry.key}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs ring-1 ring-inset",
                          entry.stock === 0
                            ? "bg-danger/5 text-danger ring-danger/20"
                            : entry.stock <= LOW_STOCK_THRESHOLD
                              ? "bg-amber-50 text-amber-800 ring-amber-200"
                              : "bg-sand text-ink-soft ring-line",
                        )}
                        title={entry.linked ? `${entry.sizes.join(" + ")} are linked and share one stock count` : (entry.variants[0].color ?? undefined)}
                      >
                        {entry.linked && <Link2 className="h-3 w-3" aria-label="Linked sizes" />}
                        {entry.sizes.join("/")} <b>{entry.stock}</b>
                      </span>
                    ))}
                  </div>
                </td>
                <td className={tableClasses.td}>
                  <div className="flex items-center gap-1">
                    <form action={toggleProductActive.bind(null, product.id)}>
                      <button
                        type="submit"
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ring-1 ring-inset",
                          product.isActive ? "bg-success/10 text-success ring-success/20" : "bg-sand text-muted ring-line",
                        )}
                        title={product.isActive ? "Click to hide from store" : "Click to publish"}
                      >
                        {product.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {product.isActive ? "Active" : "Hidden"}
                      </button>
                    </form>
                    <form action={toggleProductFeatured.bind(null, product.id)}>
                      <button
                        type="submit"
                        className={cn("rounded-full p-1.5", product.isFeatured ? "text-amber-500" : "text-line hover:text-muted")}
                        title={product.isFeatured ? "Featured — click to unfeature" : "Click to feature on home page"}
                        aria-label="Toggle featured"
                      >
                        <Star className="h-4 w-4" fill={product.isFeatured ? "currentColor" : "none"} />
                      </button>
                    </form>
                  </div>
                </td>
                <td className={`${tableClasses.td} text-end`}>
                  <Link href={productHref(product.id)} className={buttonClasses("ghost", "sm")}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      <Pagination page={page} pageCount={pageCount} href={(p) => href({ page: p })} />
    </>
  );
}
