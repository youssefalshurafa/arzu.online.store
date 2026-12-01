/** Cache tags shared by cached reads (`cacheTag`) and mutations (`updateTag`). */
export const TAGS = {
  products: "products",
  product: (slug: string) => `product:${slug}`,
  categories: "categories",
  shippingZones: "shipping-zones",
  siteContent: "site-content",
  pages: "pages",
  page: (slug: string) => `page:${slug}`,
} as const;
