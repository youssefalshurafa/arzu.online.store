"use client";

import { useTransition } from "react";
import { Trash } from "lucide-react";
import { deleteProduct } from "@/actions/admin/products";
import { Button } from "@/components/ui/button";

export function DeleteProductButton({ productId, hasOrders }: { productId: string; hasOrders: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      loading={pending}
      className="text-danger hover:border-danger"
      onClick={() => {
        const message = hasOrders
          ? "This product appears in past orders. Orders keep their details, but the product will be removed permanently. Consider deactivating it instead. Delete anyway?"
          : "Delete this product permanently?";
        if (window.confirm(message)) startTransition(() => deleteProduct(productId));
      }}
    >
      <Trash className="h-4 w-4" /> Delete
    </Button>
  );
}
