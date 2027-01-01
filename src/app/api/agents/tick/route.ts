import { NextRequest, NextResponse } from "next/server";
import { tick } from "@/server/agents/runner";
import { cronSecret, isAuthorized } from "@/lib/api-auth";

/**
 * Daily agent run, called by Vercel Cron (see vercel.json) with CRON_SECRET as a
 * Bearer token. Fails closed in production when no secret is configured.
 */
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!isAuthorized(req, cronSecret())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const results = await tick(req.nextUrl.searchParams.get("force") === "1");
  return NextResponse.json({ ok: true, ran: results.length, results });
}
