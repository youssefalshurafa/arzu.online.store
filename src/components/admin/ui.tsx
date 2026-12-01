import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-line bg-surface", className)}>{children}</div>;
}

export function StatCard({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "warn" | "rose" }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight",
          tone === "warn" && "text-amber-700",
          tone === "rose" && "text-rose-dark",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function Pagination({ page, pageCount, href }: { page: number; pageCount: number; href: (page: number) => string }) {
  if (pageCount <= 1) return null;
  const linkClass = "rounded-lg border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink";
  return (
    <nav className="mt-6 flex items-center justify-end gap-2" aria-label="Pagination">
      {page > 1 && (
        <Link href={href(page - 1)} className={linkClass}>
          Previous
        </Link>
      )}
      <span className="px-2 text-sm text-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount && (
        <Link href={href(page + 1)} className={linkClass}>
          Next
        </Link>
      )}
    </nav>
  );
}

export const tableClasses = {
  wrapper: "overflow-x-auto rounded-2xl border border-line bg-surface",
  table: "w-full min-w-160 text-sm",
  thead: "border-b border-line bg-sand/50 text-start text-xs uppercase tracking-wider text-muted",
  th: "px-4 py-3 text-start font-medium",
  td: "px-4 py-3 align-middle",
  row: "border-b border-line last:border-0 hover:bg-canvas/60",
};
