import Link from "next/link";
import type { ReactNode } from "react";
import { acknowledgeAlertAction } from "./actions";
import { RunAgentButton } from "@/components/home/RunAgentButton";
import { Card, PageHeader, Pill, Section, StatCard } from "@/components/ui/primitives";
import { fmtDateTimeIst, fmtInt, fmtMoney } from "@/lib/format";
import { getHomeView } from "@/server/services/home.service";
import { HOTEL_ROOMS } from "@/server/services/stayflexi.service";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // the "अभी जाँचें" actions run on this route

const AGENT_TEXT: Record<string, { name: string; job: string; href: string }> = {
  WEBSITE: { name: "Website", job: "Website चालू है या नहीं, speed, टूटे links", href: "/website" },
  SEO: { name: "SEO", job: "Google search में clicks और ranking", href: "/seo" },
  ANALYTICS: { name: "Analytics", job: "Website पर आने वाले लोग (GA4)", href: "/analytics" },
};

export default async function HomePage() {
  const v = await getHomeView();
  const adsBroken = v.ads.lastSync?.status === "FAILED";

  return (
    <div>
      <PageHeader title="आज की स्थिति" subtitle="हर सुबह अपने आप जाँची गई जानकारी" />

      {!v.dbConfigured && (
        <div className="mb-6 rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm text-warn">Database जुड़ा नहीं है, इसलिए पुरानी जानकारी नहीं दिख रही।</div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Tile href="/website"><StatCard label="Website health" value={v.websiteScore === null ? "—" : `${v.websiteScore}/100`} tone={v.websiteScore === null ? "default" : v.websiteScore >= 80 ? "ok" : "warn"} hint="पिछली जाँच" /></Tile>
        <Tile href="/seo"><StatCard label="Google clicks" value={fmtInt(v.search?.clicks)} hint={`${fmtInt(v.search?.impressions)} बार दिखा, 28 दिन`} /></Tile>
        <Tile href="/analytics"><StatCard label="Website visits" value={fmtInt(v.visits?.sessions)} hint="28 दिन, GA4" /></Tile>
        <Tile href="/google-ads"><StatCard label="Google Ads खर्च" value={adsBroken ? "रुका" : fmtMoney(v.ads.totals.cost)} tone={adsBroken ? "crit" : "default"} hint={adsBroken ? "Report नहीं आ रही" : "30 दिन"} /></Tile>
        <Tile href="/stayflexi">
          {v.occupancy.state === "ok" && v.occupancy.data[0] ? (
            <StatCard label="आज भरे rooms" value={`${v.occupancy.data[0].booked}/${HOTEL_ROOMS}`} tone="ok" hint={`${v.occupancy.data[0].pct}% occupancy`} />
          ) : (
            <StatCard label="Stayflexi" value={v.occupancy.state === "off" ? "जुड़ा नहीं" : "रुका"} tone={v.occupancy.state === "off" ? "warn" : "crit"} hint="Occupancy के लिए" />
          )}
        </Tile>
      </div>

      {v.alerts.length > 0 && (
        <Section title="ध्यान दें">
          <div className="grid gap-3">
            {v.alerts.map((a) => (
              <Card key={a.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <Pill tone={a.severity === "CRITICAL" ? "crit" : "warn"}>{a.severity === "CRITICAL" ? "ज़रूरी" : "चेतावनी"}</Pill>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-text">{a.title}</div>
                      {a.detail && <div className="break-words text-xs text-muted">{a.detail}</div>}
                    </div>
                  </div>
                  <form action={acknowledgeAlertAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="whitespace-nowrap rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-text">देख लिया</button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        </Section>
      )}

      <Section title="रोज़ की जाँच">
        <div className="grid gap-4 lg:grid-cols-3">
          {v.agents.map((a) => {
            const t = AGENT_TEXT[a.kind];
            const last = a.recentTasks[0];
            const failed = a.status === "FAILED";
            return (
              <Card key={a.kind}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link href={t?.href ?? "/"} className="text-sm font-semibold text-text hover:text-brand">{t?.name ?? a.name}</Link>
                      <Pill tone={failed ? "crit" : a.lastRunAt ? "ok" : "muted"}>{failed ? "रुकी" : a.lastRunAt ? "ठीक" : "अभी नहीं चली"}</Pill>
                    </div>
                    <p className="mt-1 text-xs text-muted">{t?.job ?? a.mission}</p>
                  </div>
                  <RunAgentButton kind={a.kind} />
                </div>
                <p className="mt-3 text-xs text-muted">पिछली जाँच: <span className="text-text">{fmtDateTimeIst(a.lastRunAt)}</span></p>
                {last?.error && <p className="mt-2 text-xs text-crit">{last.error}</p>}
              </Card>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

function Tile({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="block rounded-xl transition-opacity hover:opacity-80">{children}</Link>;
}
