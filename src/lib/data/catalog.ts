import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { PAGE_SIZE, sortSizes, sortSizeLabels } from "@/lib/constants";
import { TAGS } from "./tags";
import type { Prisma } from "@/generated/prisma/client";
import type { SizeGuide } from "@/generated/prisma/enums";

// ─── Shapes returned to UI ───────────────────────────────────────────────────

export type CardVariant = { id: string; size: string; color: string | null; stock: number };

export type ProductCardData = {
  id: string;
  slug: string;
  modelCode: string;
  titleEn: string;
  titleAr: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  isFeatured: boolean;
  createdAt: Date;
  category: { slug: string; nameEn: string; nameAr: string };
  variants: CardVariant[];
};

export type CategoryRef = { slug: string; nameEn: string; nameAr: string };

export type ProductDetail = Omit<ProductCardData, "category"> & {
  descriptionEn: string;
  descriptionAr: string;
  categoryId: string;
  /** `parent` is the section (e.g. Kids) when the product is in a subcategory (e.g. Boys). */
  category: CategoryRef & { parent: CategoryRef | null };
  sizeGuide: SizeGuide;
};

export type CategorySummary = {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  sizeGuide: SizeGuide;
  /** Set on subcategories (Boys, Girls) to their section's id (Kids). */
  parentId: string | null;
  /** Active products in the category, including its subcategories' products. */
  productCount: number;
  coverImage: string | null;
};

export type CategoryNode = CategorySummary & { children: CategorySummary[] };

export type ShippingZoneOption = {
  id: string;
  governorateEn: string;
  governorateAr: string;
  shippingFee: number;
  estimatedDays: string;
};

export type ShopSort = "newest" | "price-asc" | "price-desc";

export type ShopQuery = {
  q?: string;
  category?: string;
  sizes?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: ShopSort;
  page?: number;
};

export type ShopResult = {
  items: ProductCardData[];
  total: number;
  page: number;
  pageCount: number;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const cardSelect = {
  id: true,
  slug: true,
  modelCode: true,
  titleEn: true,
  titleAr: true,
  price: true,
  compareAtPrice: true,
  images: true,
  isFeatured: true,
  createdAt: true,
  category: { select: { slug: true, nameEn: true, nameAr: true } },
  variants: { select: { id: true, size: true, color: true, stock: true } },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toCard(row: CardRow): ProductCardData {
  return { ...row, variants: sortSizes(row.variants) };
}

const activeProduct = { isActive: true } satisfies Prisma.ProductWhereInput;

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function getCategories(): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.categories, TAGS.products);

  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    select: {
      id: true,
      slug: true,
      nameEn: true,
      nameAr: true,
      sizeGuide: true,
      parentId: true,
      _count: { select: { products: { where: activeProduct } } },
      products: {
        where: activeProduct,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 1,
        select: { images: true },
      },
    },
  });

  const own = categories.map(({ _count, products, ...category }) => ({
    ...category,
    productCount: _count.products,
    coverImage: products[0]?.images[0] ?? null,
  }));

  // A section also counts (and can borrow its cover from) its subcategories.
  return own.map((category) => {
    const children = own.filter((c) => c.parentId === category.id);
    return {
      ...category,
      productCount: category.productCount + children.reduce((sum, c) => sum + c.productCount, 0),
      coverImage: category.coverImage ?? children.find((c) => c.coverImage)?.coverImage ?? null,
    };
  });
}

/** Top-level categories with their subcategories, keeping the sort order. */
export function categoryTree(categories: CategorySummary[]): CategoryNode[] {
  const ids = new Set(categories.map((c) => c.id));
  return categories
    .filter((c) => !c.parentId || !ids.has(c.parentId))
    .map((c) => ({ ...c, children: categories.filter((child) => child.parentId === c.id) }));
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const rows = await db.product.findMany({
    where: { ...activeProduct, isFeatured: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

export async function getNewArrivals(limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const rows = await db.product.findMany({
    where: activeProduct,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.product(slug));

  const row = await db.product.findFirst({
    where: { slug, ...activeProduct },
    select: {
      ...cardSelect,
      descriptionEn: true,
      descriptionAr: true,
      categoryId: true,
      category: {
        select: {
          slug: true,
          nameEn: true,
          nameAr: true,
          sizeGuide: true,
          parent: { select: { slug: true, nameEn: true, nameAr: true } },
        },
      },
    },
  });
  if (!row) return null;

  const { category, ...rest } = row;
  return {
    ...rest,
    variants: sortSizes(rest.variants),
    category: { slug: category.slug, nameEn: category.nameEn, nameAr: category.nameAr, parent: category.parent },
    sizeGuide: category.sizeGuide,
  };
}

export async function getRelatedProducts(categoryId: string, excludeId: string, limit = 4): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const rows = await db.product.findMany({
    where: { ...activeProduct, categoryId, id: { not: excludeId } },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** Distinct sizes that exist on active products, for the shop filter. */
export async function getAvailableSizes(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const rows = await db.productVariant.findMany({
    where: { product: activeProduct },
    distinct: ["size"],
    select: { size: true },
  });
  return sortSizeLabels(rows.map((r) => r.size));
}

export async function searchProducts(query: ShopQuery): Promise<ShopResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.products);

  const page = Math.max(1, Math.floor(query.page ?? 1));
  const where: Prisma.ProductWhereInput = { ...activeProduct };
  const and: Prisma.ProductWhereInput[] = [];

  const q = query.q?.trim();
  if (q) {
    const digits = q.replace(/^#/, "");
    const named: Prisma.CategoryWhereInput = {
      OR: [{ nameEn: { contains: q, mode: "insensitive" } }, { nameAr: { contains: q, mode: "insensitive" } }],
    };
    and.push({
      OR: [
        { modelCode: { startsWith: digits } },
        { titleEn: { contains: q, mode: "insensitive" } },
        { titleAr: { contains: q, mode: "insensitive" } },
        { category: { OR: [named, { parent: named }] } },
      ],
    });
  }

  // A section (e.g. Kids) includes its subcategories' products.
  if (query.category) {
    and.push({ category: { OR: [{ slug: query.category }, { parent: { slug: query.category } }] } });
  }

  if (query.sizes && query.sizes.length > 0) {
    and.push({ variants: { some: { size: { in: query.sizes }, stock: { gt: 0 } } } });
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    and.push({
      price: {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      },
    });
  }

  if (and.length) where.AND = and;

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price-asc"
      ? [{ price: "asc" }, { createdAt: "desc" }]
      : query.sort === "price-desc"
        ? [{ price: "desc" }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }];

  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: cardSelect,
    }),
  ]);

  return {
    items: rows.map(toCard),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getShippingZones(): Promise<ShippingZoneOption[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.shippingZones);
  return loadShippingZones();
}

/** Uncached read of the active governorates (checkout refreshes with this on every visit). */
export async function loadShippingZones(): Promise<ShippingZoneOption[]> {
  return db.shippingZone.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { governorateEn: "asc" }],
    select: { id: true, governorateEn: true, governorateAr: true, shippingFee: true, estimatedDays: true },
  });
}
