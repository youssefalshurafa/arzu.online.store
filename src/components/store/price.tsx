import { formatEGP } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type PriceProps = {
  price: number;
  compareAtPrice?: number | null;
  locale: Locale;
  className?: string;
  size?: "sm" | "md" | "lg";
};

export function Price({ price, compareAtPrice, locale, className, size = "md" }: PriceProps) {
  const onSale = Boolean(compareAtPrice && compareAtPrice > price);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span
        className={cn(
          "font-semibold text-ink",
          size === "sm" && "text-sm",
          size === "md" && "text-base",
          size === "lg" && "text-2xl",
          onSale && "text-rose-dark",
        )}
      >
        {formatEGP(price, locale)}
      </span>
      {onSale && compareAtPrice ? (
        <span className={cn("text-muted line-through", size === "lg" ? "text-base" : "text-xs")}>
          {formatEGP(compareAtPrice, locale)}
        </span>
      ) : null}
    </p>
  );
}
