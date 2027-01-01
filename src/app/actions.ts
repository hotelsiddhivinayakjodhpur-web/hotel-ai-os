"use server";

import { revalidatePath } from "next/cache";
import { AGENT_DEFINITIONS } from "@/server/agents/registry";
import { runAgent } from "@/server/agents/runner";
import { requireSession } from "@/server/auth/current-user";
import { metricRepository } from "@/server/repositories/metric.repository";

export interface RunState {
  error?: string;
}

/** "अभी जाँचें": run one department check now. */
export async function runAgentAction(_prev: RunState, form: FormData): Promise<RunState> {
  await requireSession();
  const def = AGENT_DEFINITIONS.find((a) => a.kind === form.get("kind"));
  if (!def) return { error: "यह जाँच मौजूद नहीं है।" };
  const result = await runAgent(def);
  revalidatePath("/");
  return result.ok ? {} : { error: result.summary };
}

/** Mark an alert as seen. */
export async function acknowledgeAlertAction(form: FormData): Promise<void> {
  await requireSession();
  const id = form.get("id");
  if (typeof id === "string" && id) await metricRepository.acknowledgeAlert(id);
  revalidatePath("/");
}
