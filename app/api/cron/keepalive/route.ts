import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const maxDuration = 30;


/**
 * Lightweight ping so Supabase free-tier Postgres is not paused for inactivity.
 * Scheduled daily via Vercel Cron.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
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
