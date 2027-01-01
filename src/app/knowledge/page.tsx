import { Card, EmptyState, PageHeader, Pill, Section } from "@/components/ui/primitives";
import { getKnowledge } from "@/server/services/knowledge.service";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = {
  hotel_profile: "Hotel की जानकारी", rooms: "Rooms", restaurant: "खाना", management_notes: "Management notes", gst: "GST",
  sop: "Staff SOP", facilities: "सुविधाएँ", local_attractions: "आसपास", contact: "Contact", parking: "Parking",
  policies: "नियम", payments: "Payment", cancellation: "Cancellation", emergency: "Emergency", offers: "Offers",
};

export default async function KnowledgePage() {
  const kb = await getKnowledge();
  return (
    <div>
      <PageHeader title="Hotel के नियम" subtitle="Hotel की लिखी हुई जानकारी और policies" action={kb ? <Pill tone="info">{kb.total} लेख</Pill> : undefined} />
      {!kb ? (
        <EmptyState title="जानकारी नहीं खुली" body="Database से जवाब नहीं मिला।" />
      ) : (
        <>
          {kb.needsReview > 0 && (
            <div className="mb-6 rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm text-warn">
              {kb.total} में से {kb.needsReview} लेख अभी जाँचने बाकी हैं। Guest को बताने से पहले मिला लें।
            </div>
          )}
          {kb.groups.map(([category, rows]) => (
            <Section key={category} title={LABEL[category] ?? category}>
              <div className="grid gap-3 lg:grid-cols-2">
                {rows.map((r) => (
                  <Card key={r.id}>
                    <details>
                      <summary className="cursor-pointer text-sm font-medium text-text">
                        {r.title} {r.classification === "internal" && <span className="text-xs text-warn">(केवल staff)</span>}
                      </summary>
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">{r.content}</p>
                    </details>
                  </Card>
                ))}
              </div>
            </Section>
          ))}
        </>
      )}
    </div>
  );
}
