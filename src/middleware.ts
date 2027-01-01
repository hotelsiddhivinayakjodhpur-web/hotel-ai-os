import { NextResponse, type NextRequest } from "next/server";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, verifySessionToken } from "@/lib/auth/session";

/**
 * The whole dashboard needs a login. Only these paths are public:
 * the login and legal pages, the health check (booleans only), and the two cron
 * endpoints, which check CRON_SECRET themselves.
 */
const PUBLIC_PATHS = new Set(["/login", "/privacy", "/terms", "/api/health", "/api/agents/tick", "/api/google-ads/sync"]);

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const res = NextResponse.next();
  const fresh = await createSessionToken(session);
  if (fresh) res.cookies.set(SESSION_COOKIE, fresh, sessionCookieOptions);
  return res;
}
