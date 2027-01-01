import { Card, EmptyState, PageHeader, Pill, Section, StatCard } from "@/components/ui/primitives";
import { fmtInt, fmtMoney, shortDate } from "@/lib/format";
import { getCommission, getOccupancy, HOTEL_ROOMS, type OccupancyDay } from "@/server/services/stayflexi.service";

export const dynamic = "force-dynamic";

const SUBTITLE = "Dashboard Stayflexi से केवल पढ़ता है। Rate, room या booking यहाँ से नहीं बदल सकते।";

export default async function StayflexiPage() {
  const [occ, com] = await Promise.all([getOccupancy(), getCommission()]);

  if (occ.state === "off") {
    return (
      <div>
        <PageHeader title="Stayflexi" subtitle={SUBTITLE} action={<Pill tone="warn">जुड़ा नहीं</Pill>} />
        <EmptyState title="Key आनी बाकी है" body="Vercel की Environment Variables में STAYFLEXI_API_KEY डालने पर occupancy और OTA commission यहाँ दिखेंगे। Key किसी chat में न भेजें।" />
      </div>
    );
  }

  const ok = occ.state === "ok";
  const totals = com.state === "ok" ? com.data.reduce((t, c) => ({ gross: t.gross + c.gross, commission: t.commission + c.commission, bookings: t.bookings + c.bookings }), { gross: 0, commission: 0, bookings: 0 }) : null;

  return (
    <div>
      <PageHeader title="Stayflexi" subtitle={SUBTITLE} action={<Pill tone={ok ? "ok" : "crit"}>{ok ? "जुड़ा है" : "रुका है"}</Pill>} />

      {occ.state === "error" ? <Problem text={occ.message} /> : occ.data.length === 0 ? <Problem text="Stayflexi ने आने वाली तारीखों की जानकारी नहीं दी।" /> : <Occupancy days={occ.data} />}

      <Section title="OTA commission, पिछले 30 दिन के check-out">
        {com.state === "error" && <Problem text={com.message} />}
        {com.state === "ok" && totals && (
          <Card>
            {com.data.length === 0 ? (
              <p className="text-sm text-muted">इन दिनों में कोई OTA commission नहीं मिला।</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="pb-2">Channel</th>
                      <th className="pb-2 text-right">Bookings</th>
                      <th className="pb-2 text-right">कुल बिक्री</th>
                      <th className="pb-2 text-right">Commission</th>
                      <th className="pb-2 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {com.data.map((c) => (
                      <tr key={c.channel} className="border-t border-border/60">
                        <td className="py-2 pr-3 text-text">{c.channel}</td>
                        <td className="py-2 text-right text-muted">{fmtInt(c.bookings)}</td>
                        <td className="py-2 text-right text-muted">{fmtMoney(c.gross)}</td>
                        <td className="py-2 text-right text-text">{fmtMoney(c.commission)}</td>
                        <td className="py-2 text-right text-muted">{c.pct.toFixed(1)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-border font-semibold text-text">
                      <td className="py-2">कुल</td>
                      <td className="py-2 text-right">{fmtInt(totals.bookings)}</td>
                      <td className="py-2 text-right">{fmtMoney(totals.gross)}</td>
                      <td className="py-2 text-right">{fmtMoney(totals.commission)}</td>
                      <td className="py-2 text-right">{totals.gross > 0 ? ((totals.commission / totals.gross) * 100).toFixed(1) : "—"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </Section>
    </div>
  );
}

function Problem({ text }: { text: string }) {
  return <div className="rounded-lg border border-crit/40 bg-crit/10 p-4 text-sm text-crit">{text}</div>;
}

function avg(days: OccupancyDay[]): number {
  return Math.round(days.reduce((n, d) => n + d.pct, 0) / Math.max(1, days.length));
}

function Occupancy({ days }: { days: OccupancyDay[] }) {
  const week = days.slice(0, 7);
  const tonight = days[0];
  if (!tonight) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="आज भरे rooms" value={`${tonight.booked}/${HOTEL_ROOMS}`} hint={`${tonight.pct}% occupancy`} />
        <StatCard label="आज खाली" value={tonight.free} tone={tonight.free > 10 ? "warn" : "default"} />
        <StatCard label="अगले 7 दिन" value={`${avg(week)}%`} hint="औसत occupancy, अभी तक की booking" />
        <StatCard label="अगले 30 दिन" value={`${avg(days)}%`} hint="औसत occupancy, अभी तक की booking" />
      </div>
      <Section title="आने वाली रातें">
        <Card>
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {days.map((d) => (
              <li key={d.date} className="flex items-center gap-3 text-sm">
                <span className="w-14 shrink-0 text-muted">{shortDate(d.date)}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, d.pct)}%` }} />
                </span>
                <span className="w-24 shrink-0 text-right text-text">{d.booked} भरे, {d.free} खाली</span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>
    </>
  );
}
