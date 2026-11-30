import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

/**
 * Lightweight ping so Supabase free-tier Postgres is not paused for inactivity.
 * Scheduled daily via Vercel Cron.
 */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  const [programs, profiles] = await Promise.all([
    prisma.program.count(),
    prisma.profile.count(),
  ]);
  // Touch updated_at on nothing — a read is enough to keep the project warm.
  await prisma.$queryRaw`SELECT 1`;

  return NextResponse.json({
    ok: true,
    programs,
    profiles,
    ms: Date.now() - started,
    at: new Date().toISOString(),
  });
}
