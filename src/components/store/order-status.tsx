import { Check } from "lucide-react";
import { ORDER_STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/generated/prisma/enums";

export function OrderStatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", ORDER_STATUS_STYLES[status])}>
      {label}
    </span>
  );
}

const STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

export function OrderSteps({ status, labels }: { status: OrderStatus; labels: Record<OrderStatus, string> }) {
  if (status === "CANCELLED") return null;
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} className="flex flex-col items-center gap-2 text-center">
            <div className="flex w-full items-center">
              <span className={cn("h-0.5 flex-1", index === 0 ? "bg-transparent" : done ? "bg-ink" : "bg-line")} />
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs",
                  done ? "border-ink bg-ink text-white" : "border-line bg-surface text-muted",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span
                className={cn("h-0.5 flex-1", index === STEPS.length - 1 ? "bg-transparent" : index < current ? "bg-ink" : "bg-line")}
              />
            </div>
            <span className={cn("text-[11px] sm:text-xs", done ? "text-ink" : "text-muted")}>{labels[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}
