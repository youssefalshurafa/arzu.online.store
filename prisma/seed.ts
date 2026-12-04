import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { categories, pages, products, shippingZones } from "./seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function seedCategories() {
  const ids = new Map<string, string>();
  // Sections are listed before their subcategories, so a parent's id is always known here.
  for (const { parent, ...category } of categories) {
    const parentId = parent ? ids.get(parent) : null;
    if (parent && !parentId) throw new Error(`Category ${category.slug}: parent ${parent} must be listed first`);
    const row = await db.category.upsert({
      where: { slug: category.slug },
      // Add-only: never overwrite edits made in the admin.
      update: {},
      create: { ...category, parentId },
    });
    ids.set(category.slug, row.id);
  }
  console.log(`✓ ${categories.length} categories`);
  return ids;
}

async function seedProducts(categoryIds: Map<string, string>) {
  for (const product of products) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category ${product.category}`);

    const createdAt = new Date(Date.now() - product.ageDays * 24 * 60 * 60 * 1000);
    const data = {
      titleEn: product.titleEn,
      titleAr: product.titleAr,
      // Short URL: the title without the colour part, plus the model code.
      slug: slugify(`${product.titleEn.split(" — ")[0]}-${product.modelCode}`),
      descriptionEn: product.descriptionEn,
      descriptionAr: product.descriptionAr,
      price: product.price,
      compareAtPrice: product.compareAtPrice ?? null,
      images: product.images,
      isFeatured: product.isFeatured ?? false,
      isActive: true,
      categoryId,
    };

    const row = await db.product.upsert({
      where: { modelCode: product.modelCode },
      update: {},
      create: { ...data, modelCode: product.modelCode, createdAt },
    });

    for (const { size, color, stock } of product.variants) {
      const colorPart = color ? `-${slugify(color).toUpperCase().slice(0, 12)}` : "";
      const sku = `ARZ-${product.modelCode}-${size}${colorPart}`;
      await db.productVariant.upsert({
        where: { sku },
        // Existing variants (and their stock) are left alone on re-seed.
        update: {},
        create: { productId: row.id, size, color: color ?? null, sku, stock },
      });
    }
  }
  console.log(`✓ ${products.length} products with variants`);
}

async function seedShippingZones() {
  for (const [index, zone] of shippingZones.entries()) {
    await db.shippingZone.upsert({
      where: { governorateEn: zone.en },
      update: {},
      create: {
        governorateEn: zone.en,
        governorateAr: zone.ar,
        shippingFee: zone.fee,
        estimatedDays: zone.days,
        sortOrder: index,
      },
    });
  }
  console.log(`✓ ${shippingZones.length} shipping zones`);
}

async function seedPages() {
  for (const page of pages) {
    await db.page.upsert({ where: { slug: page.slug }, update: {}, create: page });
  }
  console.log(`✓ ${pages.length} information pages`);
}

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) {
    console.warn("! SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (8+ chars) not set — skipping admin user");
    return;
  }
  if (password === "change-me-to-a-strong-password") {
    console.warn("! SEED_ADMIN_PASSWORD is still the example value — change it before going live");
  }
  await db.user.upsert({
    where: { email },
    // The store owner is the super admin (can invite and remove other admins).
    update: { role: "SUPER_ADMIN" },
    create: {
      email,
      name: process.env.SEED_ADMIN_NAME?.trim() || "Store owner",
      role: "SUPER_ADMIN",
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log(`✓ super admin ${email}`);
}

async function seedCounter() {
  // The next order placed becomes ARZ-10045.
  await db.counter.upsert({ where: { id: "order" }, update: {}, create: { id: "order", value: 10044 } });
  console.log("✓ order number counter");
}

async function main() {
  const categoryIds = await seedCategories();
  await seedProducts(categoryIds);
  await seedShippingZones();
  await seedPages();
  await seedAdmin();
  await seedCounter();
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
