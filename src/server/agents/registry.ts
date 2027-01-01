import type { AgentDefinition } from "./types";
import { websiteAgent } from "./website.agent";
import { seoAgent } from "./seo.agent";
import { analyticsAgent } from "./analytics.agent";

/** The three department agents. Order = display order. */
export const AGENT_DEFINITIONS: AgentDefinition[] = [
  websiteAgent,
  seoAgent,
  analyticsAgent,
];

export const AGENT_BY_KIND = Object.fromEntries(
  AGENT_DEFINITIONS.map((a) => [a.kind, a]),
) as Record<AgentDefinition["kind"], AgentDefinition>;
