"use client";

import { actionFormProps } from "@/lib/submit-without-reset";
import { useActionState, useState } from "react";
import { CircleCheck } from "lucide-react";
import { updateOrderStatus, type OrderStatusState } from "@/actions/admin/orders";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ORDER_STATUSES } from "@/lib/constants";
import type { OrderStatus } from "@/generated/prisma/enums";

const LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function OrderStatusForm({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [state, action, pending] = useActionState(updateOrderStatus.bind(null, orderId), {} as OrderStatusState);
  const [next, setNext] = useState<OrderStatus>(status);

  const note =
    next === status
      ? null
      : next === "CANCELLED"
        ? "Items will be returned to stock."
        : status === "CANCELLED"
          ? "Items will be taken from stock again."
          : next === "DELIVERED"
            ? "Cash on delivery orders are marked as paid."
            : null;

  return (
    <form {...actionFormProps(action)} className="space-y-3">
      <Select name="status" value={next} onChange={(e) => setNext(e.target.value as OrderStatus)} aria-label="Order status">
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {LABELS[s]}
          </option>
        ))}
      </Select>
      {note && <p className="text-xs text-muted">{note}</p>}
      <Button type="submit" className="w-full" loading={pending} disabled={next === status}>
        Update status
      </Button>
      {state.error && (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.savedAt && !state.error && !pending && next === status && (
        <p className="flex items-center gap-1.5 text-sm text-success" role="status">
          <CircleCheck className="h-4 w-4 shrink-0" /> Status updated. Let the customer know with the WhatsApp message below.
        </p>
      )}
    </form>
  );
}
