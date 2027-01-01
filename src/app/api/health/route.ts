import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { stayflexiConfigured } from "@/lib/stayflexi";
import { validateRuntimeEnv } from "@/lib/runtime-validation";

/**
 * Health/readiness endpoint. Reports which subsystems are configured WITHOUT
 * making external calls or leaking secret values (booleans only), and includes
 * the runtime validation result so monitoring can alert on misconfiguration.
 */
export const runtime = "nodejs";

export async function GET() {
  const validation = validateRuntimeEnv();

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
    },
    { status: validation.ok ? 200 : 503 },
  );
}
