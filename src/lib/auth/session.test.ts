import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, SESSION_TTL_MS, verifySessionToken } from "./session";

const user = { sub: "u1", email: "a@example.test", role: "ADMIN" as const };

describe("session token", () => {
  beforeEach(() => vi.stubEnv("AUTH_SECRET", "test-secret-long-enough"));
  afterEach(() => vi.unstubAllEnvs());

  it("accepts its own token", async () => {
    expect(await verifySessionToken((await createSessionToken(user))!)).toMatchObject(user);
  });

  it("expires after 30 minutes", async () => {
    const t = (await createSessionToken(user, 0))!;
    expect(await verifySessionToken(t, SESSION_TTL_MS - 1)).not.toBeNull();
    expect(await verifySessionToken(t, SESSION_TTL_MS)).toBeNull();
  });

  it("rejects a changed payload, a changed secret and garbage", async () => {
    const t = (await createSessionToken({ ...user, role: "STAFF" }))!;
    const forged = btoa(JSON.stringify({ ...user, iat: 0, exp: 9e15 }));
    expect(await verifySessionToken(`${forged}.${t.split(".")[1]}`)).toBeNull();
    expect(await verifySessionToken("not-a-token")).toBeNull();
    vi.stubEnv("AUTH_SECRET", "another-secret-long-enough");
    expect(await verifySessionToken(t)).toBeNull();
  });

  it("fails closed without a usable AUTH_SECRET", async () => {
    vi.stubEnv("AUTH_SECRET", "short");
    expect(await createSessionToken(user)).toBeNull();
  });
});
