import type { UnifiedAnalytics } from "./analytics.service";
import { metricRepository } from "@/server/repositories/metric.repository";
import { AGENT_DEFINITIONS } from "@/server/agents/registry";
import { safeDb } from "./db-guard";
import { getAdsReport } from "./google-ads-report.service";
import { getOperationsView } from "./operations.service";
import { getOccupancy } from "./stayflexi.service";

/**
 * Home page. Uses what the daily agents already saved, so it opens
 * fast. Only today's occupancy comes from outside (Stayflexi, kept 10 minutes).
 */
export async function getHomeView() {
  const [ops, ads, alerts, occupancy] = await Promise.all([
    getOperationsView(),
    getAdsReport(),
    safeDb(() => metricRepository.openAlerts(AGENT_DEFINITIONS.map((a) => a.name)), []),
    getOccupancy(),
  ]);
  const memory = <T>(kind: string, key: string) =>
    (ops.agents.find((a) => a.kind === kind)?.memory.find((m) => m.key === key)?.value as T | undefined) ?? null;

  return {
    dbConfigured: ops.dbConfigured,
    agents: ops.agents,
    alerts,
    ads,
    websiteScore: memory<{ healthScore?: number }>("WEBSITE", "lastAudit")?.healthScore ?? null,
    search: memory<{ clicks?: number; impressions?: number; position?: number }>("SEO", "lastTotals"),
    visits: memory<Partial<UnifiedAnalytics>>("ANALYTICS", "lastUnified")?.analytics?.overview ?? null,
    occupancy,
  };
}
