import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Supabase's pooler only allows a handful of clients. Prisma's default pool is
 * (CPU cores × 2 + 1), which can exceed that and cause "Can't reach database
 * server" errors — so cap the pool unless the URL already sets a limit.
 */
function databaseUrl() {
  const raw = process.env.DIRECT_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "3");
    }
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }
    // Some connections to the Supabase pooler take 3–4s to open; Prisma's 5s
    // default then fails with "Can't reach database server".
    if (!url.searchParams.has("connect_timeout")) {
      url.searchParams.set("connect_timeout", "30");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function createPrisma() {
  const url = databaseUrl();
  return new PrismaClient({
    // Only override when the env var exists — passing `url: undefined` makes Prisma
    // throw at import time (e.g. during `next build` on Vercel).
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
