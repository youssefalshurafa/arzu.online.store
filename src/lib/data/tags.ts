/** Cache tags shared by cached reads (`cacheTag`) and mutations (`updateTag`). */
export const TAGS = {
  products: "products",
  product: (slug: string) => `product:${slug}`,
  categories: "categories",
  shippingZones: "shipping-zones",
} as const;
