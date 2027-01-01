import { env } from "./env";

/**
 * Runtime configuration validation. `env.ts` guarantees values are well-formed;
 * this layer checks that the credentials the dashboard needs are
 * actually present, and produces a clear, actionable report for the UI + the
 * health endpoint (instead of failing deep inside an API call).
 */
export interface EnvCheck {
  key: string;
  present: boolean;
  required: boolean;
  hint: string;
}

export interface RuntimeValidation {
  ok: boolean; // all REQUIRED present
  missingRequired: string[];
  checks: EnvCheck[];
}

export function validateRuntimeEnv(): RuntimeValidation {
  const checks: EnvCheck[] = [
    { key: "DATABASE_URL", present: Boolean(env.DATABASE_URL), required: true, hint: "Supabase pooled connection string (port 6543)." },
    { key: "DIRECT_URL", present: Boolean(env.DIRECT_URL), required: true, hint: "Supabase direct connection string (port 5432) for the Prisma client." },
    { key: "AUTH_SECRET", present: Boolean(env.AUTH_SECRET), required: true, hint: "16+ random characters. Nobody can log in without it." },
    { key: "CRON_SECRET", present: Boolean(env.CRON_SECRET), required: true, hint: "The daily checks refuse to run without it." },
    { key: "GOOGLE_SERVICE_ACCOUNT_JSON_BASE64", present: Boolean(env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64), required: true, hint: "base64 of the Google service-account JSON." },
    { key: "GSC_SITE_URL", present: Boolean(env.GSC_SITE_URL), required: true, hint: "Search Console property (e.g. sc-domain:hotelsiddhi-vinayak.com)." },
    { key: "GA4_PROPERTY_ID", present: Boolean(env.GA4_PROPERTY_ID), required: true, hint: "Numeric GA4 property id (enable the GA4 Admin/Data API to obtain it)." },
  ];

  const missingRequired = checks.filter((c) => c.required && !c.present).map((c) => c.key);
  return { ok: missingRequired.length === 0, missingRequired, checks };
}

