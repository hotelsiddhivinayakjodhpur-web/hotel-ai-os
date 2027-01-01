import { ChartCard, LineChart } from "@/components/charts/Charts";
import { Card, EmptyState, PageHeader, Pill, Section, StatCard } from "@/components/ui/primitives";
import { fmtDateTimeIst, fmtInt, fmtMoney, shortDate } from "@/lib/format";
import { getAdsCampaigns, getAdsReport } from "@/server/services/google-ads-report.service";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; tone: "ok" | "muted" }> = {
  ENABLED: { label: "चालू", tone: "ok" },
  PAUSED: { label: "रुका हुआ", tone: "muted" },
};

export default async function GoogleAdsPage() {
  const [report, live] = await Promise.all([getAdsReport(), getAdsCampaigns()]);

  if (!report.configured) {
    return (
      <div>
        <PageHeader title="Google Ads report" subtitle="केवल report, यहाँ से कोई खर्च या बदलाव नहीं होता" />
        <EmptyState title="Google Ads जुड़ा नहीं है" body="GOOGLE_ADS_* settings Vercel में डालने पर report यहाँ दिखेगी।" />
      </div>
    );
  }

  const failed = report.lastSync?.status === "FAILED";
  return (
    <div>
      <PageHeader
        title="Google Ads report"
        subtitle="पिछले 30 दिन. केवल report, यहाँ से कोई खर्च या बदलाव नहीं होता"
        action={<Pill tone={failed ? "crit" : "ok"}>{failed ? "Report रुकी है" : "Report चालू"}</Pill>}
      />

      {failed && (
        <div className="mb-6 rounded-lg border border-crit/40 bg-crit/10 p-4 text-sm text-crit">
          <p>Google Ads से नई जानकारी नहीं आ रही। आखिरी सफल report: {fmtDateTimeIst(report.lastSuccessAt)}. नीचे के 0 को असली 0 न मानें।</p>
          {report.lastSync?.error && <p className="mt-1 text-xs opacity-80">{report.lastSync.error}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="खर्च" value={fmtMoney(report.totals.cost)} />
        <StatCard label="Clicks" value={fmtInt(report.totals.clicks)} />
        <StatCard label="बार दिखा" value={fmtInt(report.totals.impressions)} />
        <StatCard label="Conversions" value={fmtInt(report.totals.conversions)} hint="Phone, WhatsApp, booking clicks" />
      </div>
      <p className="mt-2 text-xs text-muted">
        आखिरी दिन जिसका data है: {report.lastDataDate ?? "—"}. आखिरी sync: {fmtDateTimeIst(report.lastSync?.at)}.
      </p>

      {report.days.length > 1 && (
        <Section title="रोज़ का खर्च">
          <ChartCard title="खर्च (₹)">
            <LineChart series={report.days.map((d) => ({ label: shortDate(d.date), value: d.cost }))} label="खर्च" valueFormat={(n) => fmtMoney(n)} />
          </ChartCard>
        </Section>
      )}

      <Section title="Campaigns">
        <Card>
          {live.error ? (
            <p className="text-sm text-crit">{live.error}</p>
          ) : live.campaigns.length === 0 ? (
            <p className="text-sm text-muted">Account में कोई campaign नहीं मिला।</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="pb-2">Campaign</th>
                    <th className="pb-2">स्थिति</th>
                    <th className="pb-2 text-right">खर्च</th>
                    <th className="pb-2 text-right">Clicks</th>
                    <th className="pb-2 text-right">Conversions</th>
                  </tr>
                </thead>
                <tbody>
                  {live.campaigns.map((c) => (
                    <tr key={c.id} className="border-t border-border/60">
                      <td className="py-2 pr-3 text-text">{c.name}</td>
                      <td className="py-2"><Pill tone={STATUS[c.status]?.tone ?? "muted"}>{STATUS[c.status]?.label ?? c.status}</Pill></td>
                      <td className="py-2 text-right text-text">{fmtMoney(c.cost)}</td>
                      <td className="py-2 text-right text-muted">{fmtInt(c.clicks)}</td>
                      <td className="py-2 text-right text-muted">{fmtInt(c.conversions)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Section>
    </div>
  );
}
