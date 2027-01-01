import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: { STAYFLEXI_API_KEY: "test-key" } }));
import { callStayflexi, parseReply } from "./stayflexi";

function server(reply: object, type = "application/json") {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const { method } = JSON.parse(String(init.body)) as { method: string };
    if (method === "initialize") return new Response("{}", { headers: { "mcp-session-id": "s1" } });
    if (method === "notifications/initialized") return new Response(null, { status: 202 });
    const json = JSON.stringify({ jsonrpc: "2.0", id: 2, ...reply });
    return new Response(type.includes("event") ? `event: message\ndata: ${json}\n\n` : json, { headers: { "content-type": type } });
  });
}
const call = (f: ReturnType<typeof server>) => callStayflexi("sf_whoami", {}, f as unknown as typeof fetch);

describe("Stayflexi MCP client", () => {
  it("reads a report from JSON and from an event stream", async () => {
    const reply = { result: { content: [{ type: "text", text: '{"ok":1}' }] } };
    expect(await call(server(reply))).toEqual({ ok: 1 });
    expect(await call(server(reply, "text/event-stream"))).toEqual({ ok: 1 });
  });

  it("keeps the session and sends the key only in the header", async () => {
    const f = server({ result: { structuredContent: { ok: 1 } } });
    await call(f);
    const [url, init] = f.mock.calls[2]!;
    expect(url).toBe("https://mcp.stayflexi.com/mcp");
    expect(init.headers).toMatchObject({ "Mcp-Session-Id": "s1", Authorization: "Bearer test-key" });
    expect(String(init.body)).not.toContain("test-key");
  });

  it("reports tool errors and refused keys", async () => {
    await expect(call(server({ result: { isError: true, content: [{ type: "text", text: "no access" }] } }))).rejects.toThrow("no access");
    const refused = vi.fn(async () => new Response("", { status: 401 }));
    await expect(call(refused as unknown as ReturnType<typeof server>)).rejects.toMatchObject({ status: 401 });
  });

  it("skips other messages in the stream", () => {
    const body = 'data: {"method":"notifications/progress"}\n\ndata: {"id":2,"result":{}}\n\n';
    expect(parseReply("text/event-stream", body, 2)).toEqual({ id: 2, result: {} });
  });
});
