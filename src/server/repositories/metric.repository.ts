import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

/** Data-access for alerts raised by the department agents. */
export const metricRepository = {
  /** Raise an alert, unless the same one is already open (the agents run daily). */
  async raiseAlert(data: Prisma.AlertUncheckedCreateInput) {
    const open = await prisma.alert.findFirst({
      where: { source: data.source, title: data.title, acknowledged: false },
      select: { id: true },
    });
    if (open) return;
    await prisma.alert.create({ data });
  },

  openAlerts(sources: string[], take = 10) {
    return prisma.alert.findMany({
      where: { acknowledged: false, source: { in: sources } },
      orderBy: [{ severity: "desc" }, { createdAt: "desc" }],
      take,
    });
  },

  acknowledgeAlert(id: string) {
    return prisma.alert.update({ where: { id }, data: { acknowledged: true, resolvedAt: new Date() } });
  },
};
