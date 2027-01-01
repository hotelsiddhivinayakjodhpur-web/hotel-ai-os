"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth/password";
import { withinLimit } from "@/lib/auth/rate-limit";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, toRole } from "@/lib/auth/session";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export interface LoginState {
  error?: string;
}

// Hash of a random string nobody knows. Compared when the account does not
// exist, so response time does not reveal which emails are registered.
const DUMMY_HASH = "$2b$12$SbixMWRKBCJEALtCnHwKx.yFN8EoFjVu2fhMuTCgRRUTFs1x0mikO";
const WINDOW_SEC = 15 * 60;
const WRONG = "Email या password सही नहीं है।";

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Email और password दोनों भरें।" };
  if (email.length > 200 || password.length > 200) return { error: WRONG };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const [ipOk, accountOk] = await Promise.all([
    withinLimit(`login:ip:${ip}`, 10, WINDOW_SEC),
    withinLimit(`login:acct:${email}`, 10, WINDOW_SEC),
  ]);
  if (!ipOk || !accountOk) return { error: "बहुत बार कोशिश हुई। 15 मिनट बाद फिर करें।" };

  let token: string | null;
  try {
    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    const role = user ? toRole(user.role) : null;
    if (!user || !ok || !user.active || !role) return { error: WRONG };
    token = await createSessionToken({ sub: user.id, email: user.email, role });
    if (!token) {
      logger.error("login_auth_secret_missing");
      return { error: "Login की setting (AUTH_SECRET) अधूरी है।" };
    }
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  } catch (e) {
    logger.error("login_failed", { message: e instanceof Error ? e.message : String(e) });
    return { error: "अभी login नहीं हो पा रहा। थोड़ी देर बाद कोशिश करें।" };
  }

  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
