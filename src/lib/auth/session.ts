/**
 * Signed session token, used by both the middleware (Edge) and server code, so
 * it only uses Web Crypto.
 *
 *   token = base64url(payload) + "." + base64url(HMAC-SHA256(payload, AUTH_SECRET))
 *
 * A session ends after 30 minutes without activity: the middleware issues a
 * fresh cookie on every request.
 */
const enc = new TextEncoder();

export const SESSION_COOKIE = "haios_session";
export const SESSION_TTL_MS = 30 * 60 * 1000;
const MIN_SECRET_LENGTH = 16;

export type Role = "ADMIN" | "OPERATOR" | "STAFF";
const ROLES: readonly string[] = ["ADMIN", "OPERATOR", "STAFF"];

export interface SessionPayload {
  sub: string;
  email: string;
  role: Role;
  iat: number;
  exp: number;
}

export function toRole(value: string): Role | null {
  return ROLES.includes(value) ? (value as Role) : null;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};

function toB64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Null when AUTH_SECRET is missing or too short: nobody can log in (fails closed). */
async function key(usage: "sign" | "verify"): Promise<CryptoKey | null> {
  const secret = process.env.AUTH_SECRET ?? "";
  if (secret.length < MIN_SECRET_LENGTH) return null;
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

export async function createSessionToken(
  user: Pick<SessionPayload, "sub" | "email" | "role">,
  now = Date.now(),
): Promise<string | null> {
  const k = await key("sign");
  if (!k) return null;
  const payload: SessionPayload = { sub: user.sub, email: user.email, role: user.role, iat: now, exp: now + SESSION_TTL_MS };
  const body = toB64url(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(body)));
  return `${body}.${toB64url(sig)}`;
}

export async function verifySessionToken(token: string | undefined, now = Date.now()): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const k = await key("verify");
  if (!k) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", k, fromB64url(sig), enc.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64url(body))) as SessionPayload;
    if (typeof p.sub !== "string" || typeof p.email !== "string" || !toRole(p.role)) return null;
    return typeof p.exp === "number" && p.exp > now ? p : null;
  } catch {
    return null;
  }
}
