import { z } from "zod";

/**
 * Centralised, validated environment access. Import `env` everywhere instead of
 * reading `process.env.*` directly — that way a missing/blank credential fails
 * loudly at boot rather than as a confusing 401 deep inside an API call.
 *
 * Everything here is SERVER-ONLY. Never import this module into a client
 * component; none of these values are NEXT_PUBLIC_.
 */
/**
 * Treat an empty string the same as "not set". Env files routinely contain
 * `FOO=""` placeholders; without this, an empty optional credential would fail
 * `.min(1)` validation instead of being correctly read as absent. This is also
 * how Stayflexi stays dormant until a key is added.
 */
const optionalStr = z.preprocess(
  (v) => (v === "" ? undefined : v),
  z.string().min(1).optional(),
);
const optionalUrl = z.preprocess(
  (v) => (v === "" ? undefined : v),
  z.string().url().optional(),
);

const schema = z.object({
  // Database
  DATABASE_URL: optionalUrl,
  DIRECT_URL: optionalUrl,

  // Dashboard login: signs the session cookie.
  AUTH_SECRET: optionalStr,

  // Stayflexi reports (read-only). The hotel id is looked up from the key, so it
  // is only needed when one key reaches several hotels.
  STAYFLEXI_API_KEY: optionalStr,
  STAYFLEXI_HOTEL_ID: optionalStr,

  // Protects the two cron endpoints. Vercel Cron sends it as a Bearer token.
  CRON_SECRET: optionalStr,

  // Google
  GA4_PROPERTY_ID: optionalStr,
  // Search Console property identifier. For a DOMAIN property this is the
  // `sc-domain:example.com` form (not a URL); for a URL-prefix property it's the
  // full `https://example.com/` string. So it is validated as a plain string.
  GSC_SITE_URL: optionalStr,
  GOOGLE_SERVICE_ACCOUNT_JSON_BASE64: optionalStr,

  // The public website URL the Website AI monitor probes (always a real URL,
  // distinct from the GSC property identifier above).
  PUBLIC_SITE_URL: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().url().default("https://hotelsiddhi-vinayak.com"),
  ),

  // Optional PageSpeed Insights API key (raises the CWV quota; works without it).
  PAGESPEED_API_KEY: optionalStr,

  // Google Ads official API (read-only)
  GOOGLE_ADS_CUSTOMER_ID: optionalStr,
  GOOGLE_ADS_DEVELOPER_TOKEN: optionalStr,
  GOOGLE_ADS_CLIENT_ID: optionalStr,
  GOOGLE_ADS_CLIENT_SECRET: optionalStr,
  GOOGLE_ADS_REFRESH_TOKEN: optionalStr,
  GOOGLE_ADS_LOGIN_CUSTOMER_ID: optionalStr,
  // Google retires each version after about a year. Change this without a code
  // change when that happens.
  GOOGLE_ADS_API_VERSION: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().regex(/^v\d+$/).default("v26"),
  ),

  // App
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = parsed.data;
