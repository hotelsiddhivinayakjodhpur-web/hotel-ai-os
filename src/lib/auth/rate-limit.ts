/**
 * Fixed-window limiter for login attempts. Counts in the shared Vercel KV store
 * when it is configured, and always in this server instance as well, so losing
 * KV weakens the limit but never removes it.
 */
const local = new Map<string, { count: number; resetAt: number }>();

function hitLocal(key: string, windowSec: number, now: number): number {
  if (local.size > 5_000) local.clear();
  const cur = local.get(key);
  if (!cur || cur.resetAt <= now) {
    local.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return 1;
  }
  return ++cur.count;
}

async function hitShared(key: string, windowSec: number): Promise<number> {
  const base = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!base || !token) return 0;
  try {
    const res = await fetch(`${base}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["SET", `rl:${key}`, 0, "EX", windowSec, "NX"],
        ["INCR", `rl:${key}`],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    const out = (await res.json()) as { result?: number }[];
    return Number(out[1]?.result ?? 0);
  } catch {
    return 0;
  }
}

/** True while `key` is within `limit` attempts per window. */
export async function withinLimit(key: string, limit: number, windowSec: number, now = Date.now()): Promise<boolean> {
  const here = hitLocal(key, windowSec, now);
  const shared = await hitShared(key, windowSec);
  return Math.max(here, shared) <= limit;
}
