"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_QTY_PER_LINE } from "@/lib/constants";

export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  modelCode: string;
  titleEn: string;
  titleAr: string;
  size: string;
  color: string | null;
  price: number;
  image: string | null;
  quantity: number;
  /** Stock known when the item was added/validated; caps the quantity stepper. */
  maxQuantity: number;
};

export type CartLineUpdate = { variantId: string; price: number; maxQuantity: number; quantity: number };

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  hasHydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  /** Applies server-validated prices/stock; drops lines that are no longer sold. */
  reconcile: (lines: CartLineUpdate[], removedVariantIds: string[]) => void;
  open: () => void;
  close: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      hasHydrated: false,

      addItem: (item, quantity = 1) =>
        set((state) => {
          const cap = Math.min(item.maxQuantity, MAX_QTY_PER_LINE);
          const existing = state.items.find((line) => line.variantId === item.variantId);
          if (existing) {
            return {
              isOpen: true,
              items: state.items.map((line) =>
                line.variantId === item.variantId
                  ? { ...line, ...item, quantity: Math.min(line.quantity + quantity, cap) }
                  : line,
              ),
            };
          }
          return { isOpen: true, items: [...state.items, { ...item, quantity: Math.min(quantity, cap) }] };
        }),

      setQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items
            .map((line) =>
              line.variantId === variantId
                ? { ...line, quantity: Math.min(Math.max(quantity, 0), Math.min(line.maxQuantity, MAX_QTY_PER_LINE)) }
                : line,
            )
            .filter((line) => line.quantity > 0),
        })),

      removeItem: (variantId) => set((state) => ({ items: state.items.filter((line) => line.variantId !== variantId) })),

      clear: () => set({ items: [] }),

      reconcile: (lines, removedVariantIds) =>
        set((state) => ({
          items: state.items
            .filter((line) => !removedVariantIds.includes(line.variantId))
            .map((line) => {
              const update = lines.find((u) => u.variantId === line.variantId);
              return update
                ? { ...line, price: update.price, maxQuantity: update.maxQuantity, quantity: update.quantity }
                : line;
            })
            .filter((line) => line.quantity > 0),
        })),

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    {
      name: "arzu-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      // Rehydrated manually after mount (see CartHydration) to avoid SSR mismatches.
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useCart.setState({ hasHydrated: true });
      },
    },
  ),
);

export function cartCount(items: CartItem[]) {
  return items.reduce((sum, line) => sum + line.quantity, 0);
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((sum, line) => sum + line.price * line.quantity, 0);
}
