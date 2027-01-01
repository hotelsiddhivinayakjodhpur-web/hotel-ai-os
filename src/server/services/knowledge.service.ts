import { prisma } from "@/lib/prisma";
import { safeDb } from "./db-guard";

/** Hotel rules and facts, grouped by category. Read-only. */
export async function getKnowledge() {
  const rows = await safeDb(
    () =>
      prisma.kbArticle.findMany({
        where: { isActive: true, classification: { in: ["public", "internal"] } },
        orderBy: [{ category: "asc" }, { title: "asc" }],
      }),
    null,
  );
  if (!rows) return null;
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(r.category, [...(groups.get(r.category) ?? []), r]);
  return { total: rows.length, needsReview: rows.filter((r) => r.needsReview).length, groups: [...groups] };
}
