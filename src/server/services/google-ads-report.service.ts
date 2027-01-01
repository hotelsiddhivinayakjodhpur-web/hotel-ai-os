import { cached, TTL } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { addDays, today } from "@/lib/time-engine";
import { AdsApiError, adsConfigured, adsSearch, fromMicros } from "@/server/integrations/google-ads-client";
import { safeDb } from "./db-guard";

/** Google Ads report: read-only. Nothing here can create, change or spend. */
export interface AdsDay {
  date: string;
  clicks: number;
  impressions: number;
  cost: number;
  conversions: number;
}

export interface AdsCampaign {
  id: string;
  name: string;
  status: string;
  clicks: number;
  cost: number;
  conversions: number;
}

export interface AdsReport {
  configured: boolean;
  days: AdsDay[];
  totals: { clicks: number; impressions: number; cost: number; conversions: number };
  lastDataDate: string | null;
  lastSync: { at: string; status: string; error: string | null } | null;
  lastSuccessAt: string | null;
}

export async function getAdsReport(): Promise<AdsReport> {
  const since = new Date(addDays(today("ads"), -29));
  const [rows, newest, lastSync, lastSuccess] = await Promise.all([
    safeDb(() => prisma.googleAdsDaily.findMany({ where: { date: { gte: since } }, orderBy: { date: "asc" } }), []),
    safeDb(() => prisma.googleAdsDaily.findFirst({ orderBy: { date: "desc" }, select: { date: true } }), null),
    safeDb(() => prisma.googleAdsSyncLog.findFirst({ orderBy: { startedAt: "desc" } }), null),
    safeDb(() => prisma.googleAdsSyncLog.findFirst({ where: { status: "SUCCESS" }, orderBy: { startedAt: "desc" }, select: { startedAt: true } }), null),
  ]);

  const days = rows.map((r) => ({
    date: r.date.toISOString().slice(0, 10),
    clicks: r.clicks,
    impressions: r.impressions,
    cost: fromMicros(r.costMicros),
    conversions: r.conversions,
  }));
  const sum = (k: "clicks" | "impressions" | "cost" | "conversions") => days.reduce((n, d) => n + d[k], 0);

  return {
    configured: adsConfigured(),
    days,
    totals: { clicks: sum("clicks"), impressions: sum("impressions"), cost: sum("cost"), conversions: sum("conversions") },
    lastDataDate: newest?.date.toISOString().slice(0, 10) ?? null,
    lastSync: lastSync ? { at: lastSync.startedAt.toISOString(), status: lastSync.status, error: lastSync.error } : null,
    lastSuccessAt: lastSuccess?.startedAt.toISOString() ?? null,
  };
}

interface CampaignRow {
  campaign?: { id?: string; name?: string; status?: string };
  metrics?: { clicks?: string; costMicros?: string; conversions?: number };
}

/** Live campaign list, so it is always clear what is running and what is paused. */
export async function getAdsCampaigns(): Promise<{ campaigns: AdsCampaign[]; error: string | null }> {
  if (!adsConfigured()) return { campaigns: [], error: null };
  try {
    const campaigns = await cached("ads:campaigns:30d", TTL.medium, async () => {
      const rows = (await adsSearch(
        `SELECT campaign.id, campaign.name, campaign.status, metrics.clicks, metrics.cost_micros, metrics.conversions
         FROM campaign WHERE segments.date DURING LAST_30_DAYS AND campaign.status != 'REMOVED' ORDER BY campaign.name`,
      )) as CampaignRow[];
      return rows.map((r) => ({
        id: r.campaign?.id ?? "",
        name: r.campaign?.name ?? "",
        status: r.campaign?.status ?? "UNKNOWN",
        clicks: Number(r.metrics?.clicks ?? 0),
        cost: fromMicros(r.metrics?.costMicros),
        conversions: Number(r.metrics?.conversions ?? 0),
      }));
    });
    return { campaigns, error: null };
  } catch (e) {
    return { campaigns: [], error: e instanceof AdsApiError ? e.reason : e instanceof Error ? e.message : String(e) };
  }
}
