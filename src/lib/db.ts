import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

/** Read-only operations: safe to run again if the connection dropped mid-query. */
const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

/**
 * Hosted Postgres (e.g. Neon's free tier) suspends after a few idle minutes and can
 * close connections while waking up ("Server has closed the connection", P1017).
 */
function isDroppedConnection(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P1017", "P1001", "P1002"].includes(error.code)) return true;
  return /ConnectionClosed|Connection terminated|ECONNRESET|server closed the connection/i.test(String((error as Error)?.message ?? ""));
}

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  // Retry a read once when the database dropped the connection; writes are never retried.
  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }) {
          try {
            return await query(args);
          } catch (error) {
            if (!READ_OPERATIONS.has(operation) || !isDroppedConnection(error)) throw error;
            await new Promise((resolve) => setTimeout(resolve, 250));
            return query(args);
          }
        },
      },
    },
  });
}

// Reuse one client across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createPrismaClient> };

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
