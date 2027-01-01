import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { stayflexiConfigured } from "@/lib/stayflexi";
import { prisma } from "@/lib/prisma";
import { getCommission, getOccupancy } from "@/server/services/stayflexi.service";
import { validateRuntimeEnv } from "@/lib/runtime-validation";

/**
 * Health/readiness endpoint. Reports which subsystems are configured WITHOUT
 * making external calls by default or leaking secret values (booleans only), and includes
 * the runtime validation result so monitoring can alert on misconfiguration.
 */
export const runtime = "nodejs";

/**
 * `?live=1` on a preview build (private, behind the Vercel login) also tries the
 * database and Stayflexi, so settings can be proven before going live. It
 * returns row counts and error texts, never hotel figures.
 */
async function liveChecks() {
  const [database, occupancy, commission] = await Promise.all([
    prisma.$queryRaw`SELECT 1`.then(() => "ok", () => "error"),
    getOccupancy(),
    getCommission(),
  ]);
  const brief = (r: typeof occupancy | typeof commission) => (r.state === "ok" ? { state: r.state, rows: r.data.length } : r);
  return { database, stayflexi: { occupancy: brief(occupancy), commission: brief(commission) } };
}

export async function GET(req: Request) {
  const validation = validateRuntimeEnv();
  const live = process.env.VERCEL_ENV === "preview" && new URL(req.url).searchParams.get("live") === "1" ? await liveChecks() : undefined;

  const configured = {
    database: Boolean(env.DATABASE_URL),
    login: Boolean(env.AUTH_SECRET),
    cronSecret: Boolean(env.CRON_SECRET),
    stayflexi: stayflexiConfigured(),
    googleServiceAccount: Boolean(env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64),
    googleAnalytics: Boolean(env.GA4_PROPERTY_ID),
    searchConsole: Boolean(env.GSC_SITE_URL),
  };

  return NextResponse.json(
    {
      status: validation.ok ? "ok" : "degraded",
      env: env.NODE_ENV,
      configured,
      validation,
      live,
    },
    { status: validation.ok ? 200 : 503 },
  );
}
