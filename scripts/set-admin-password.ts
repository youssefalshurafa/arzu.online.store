/**
 * Sets (or resets) the admin password from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env.
 * Creates the admin account if it does not exist yet.
 *
 * Run: npm run admin:password
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || !password) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env first");
  }
  if (password.length < 8) {
    console.warn("! This password is shorter than 8 characters. Use a long, unique password before the store goes live.");
  }

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.upsert({
      where: { email },
      update: { passwordHash, role: "ADMIN" },
      create: { email, name: "ARZU Admin", role: "ADMIN", passwordHash },
    });
    console.log(`✓ Admin password updated for ${email}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
