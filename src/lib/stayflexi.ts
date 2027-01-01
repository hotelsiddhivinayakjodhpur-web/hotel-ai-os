import { env } from "@/lib/env";

/**
 * Stayflexi reports over its AI assistants (MCP) server.
 *
 * Why this and not the Channel Manager / Booking Engine APIs: those accept calls
 * that change rates, rooms and bookings (the Booking Engine even cancels a
 * booking with a GET). The MCP server only has read-only reports, so nothing in
 * this dashboard can change the hotel in Stayflexi.
 */
const MCP_URL = "https://mcp.stayflexi.com/mcp";
const PROTOCOL = "2025-06-18";
const TIMEOUT_MS = 12_000;

export type StayflexiTool = "sf_whoami" | "sf_get_forward_occupancy" | "sf_get_ota_commission";

export class StayflexiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "StayflexiError";
  }
}

export const stayflexiConfigured = (): boolean => Boolean(env.STAYFLEXI_API_KEY);

interface RpcReply {
  id?: number;
  result?: { isError?: boolean; structuredContent?: unknown; content?: { type: string; text?: string }[] };
  error?: { message?: string };
}

/** The server may answer with plain JSON or with an event stream. */
export function parseReply(contentType: string, body: string, id: number): RpcReply {
  if (!contentType.includes("text/event-stream")) return JSON.parse(body) as RpcReply;
  for (const event of body.split(/\r?\n\r?\n/)) {
    const data = event.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n");
    if (!data) continue;
    const msg = JSON.parse(data) as RpcReply;
    if (msg.id === id) return msg;
  }
  throw new StayflexiError("Stayflexi sent no answer.");
}

type FetchImpl = typeof fetch;

async function post(body: object, session: string | null, fetchImpl: FetchImpl): Promise<Response> {
  const res = await fetchImpl(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${env.STAYFLEXI_API_KEY}`,
      "MCP-Protocol-Version": PROTOCOL,
      ...(session ? { "Mcp-Session-Id": session } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", ...body }),
    cache: "no-store",
    redirect: "error", // never carry the key to another address
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new StayflexiError(`Stayflexi answered HTTP ${res.status}.`, res.status);
  return res;
}

/** Run one report and return its data. */
export async function callStayflexi<T>(tool: StayflexiTool, args: Record<string, string> = {}, fetchImpl: FetchImpl = fetch): Promise<T> {
  if (!stayflexiConfigured()) throw new StayflexiError("STAYFLEXI_API_KEY is not set.");

  const hello = await post(
    { id: 1, method: "initialize", params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "hotel-dashboard", version: "1.0.0" } } },
    null,
    fetchImpl,
  );
  const session = hello.headers.get("mcp-session-id");
  await hello.text();
  await post({ method: "notifications/initialized" }, session, fetchImpl);

  const res = await post({ id: 2, method: "tools/call", params: { name: tool, arguments: args } }, session, fetchImpl);
  const reply = parseReply(res.headers.get("content-type") ?? "", await res.text(), 2);
  const text = reply.result?.content?.find((c) => c.type === "text")?.text;
  if (reply.error || !reply.result || reply.result.isError) {
    throw new StayflexiError(reply.error?.message ?? text ?? "Stayflexi could not run the report.");
  }
  if (reply.result.structuredContent) return reply.result.structuredContent as T;
  if (!text) throw new StayflexiError("Stayflexi sent an empty report.");
  return JSON.parse(text) as T;
}
