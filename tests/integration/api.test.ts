import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as ai } from "@/app/api/ai-tafsir/route";
import { GET as search } from "@/app/api/search/route";
import { GET as verses } from "@/app/api/verses/route";
import { proxy } from "@/proxy";

const get = (path: string) => new NextRequest(`http://localhost${path}`);
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest("http://localhost/api/ai-tafsir", { method: "POST", body: JSON.stringify(body), headers: { host: "localhost", ...headers } });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/search and /api/verses", () => {
  it("returns results and rejects bad input", async () => {
    const data = await (await search(get("/api/search?q=2:255"))).json();
    expect(data.total).toBe(1);
    expect((await search(get("/api/search?q="))).status).toBe(400);
    expect((await search(get("/api/search?q=a&surah=200"))).status).toBe(400);
  });
  it("returns the requested ayahs only", async () => {
    const data = await (await verses(get("/api/verses?keys=1:1,999:1,bad"))).json();
    expect(data).toHaveLength(1);
    expect((await verses(get("/api/verses"))).status).toBe(400);
  });
});

describe("/api/ai-tafsir", () => {
  it("validates input, origin and configuration", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await ai(post({ question: "" }))).status).toBe(400);
    expect((await ai(post({ question: "hello" }, { origin: "https://evil.example" }))).status).toBe(403);
    const res = await ai(post({ question: "hello" }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "not_configured" });
  });
  it("grounds the model on the real ayah and enforces the guest limit", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", "");
    // Gemini answers as a server-sent event stream.
    const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "উত্তর" }] }, finishReason: "STOP" }] })}\n\n`;
    const fetchMock = vi.fn().mockImplementation(async () => new Response(sse));
    vi.stubGlobal("fetch", fetchMock);
    // Reading the reply to the end releases the duplicate-question lock, as the chat page does.
    const ask = async () => {
      const res = await ai(post({ question: "এই আয়াতের অর্থ?", s: 1, a: 1 }, { "x-forwarded-for": "10.0.0.7" }));
      return { status: res.status, body: await res.text() };
    };
    for (let i = 0; i < 3; i++) {
      const reply = await ask();
      expect(reply.status).toBe(200);
      expect(reply.body).toContain('"delta":"উত্তর"');
      expect(reply.body).toContain('"type":"done"');
    }
    expect((await ask()).status).toBe(429);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.systemInstruction.parts[0].text).toContain("VERIFIED AYAH (Al-Fatihah 1:1)");
  });
});

describe("proxy", () => {
  const run = (path: string) => proxy(get(path));
  it("keeps Bengali URLs clean", () => {
    expect(run("/surah").headers.get("x-middleware-rewrite")).toBe("http://localhost/bn/surah");
    expect(run("/bn/surah").headers.get("location")).toBe("http://localhost/surah");
    expect(run("/en/surah").headers.get("x-middleware-next")).toBe("1");
  });
  it("redirects friendly surah addresses", () => {
    expect(run("/surafatiha").headers.get("location")).toBe("http://localhost/surah/al-fatihah");
    expect(run("/en/surayasin").headers.get("location")).toBe("http://localhost/en/surah/ya-sin");
    expect(run("/support").headers.get("x-middleware-rewrite")).toBe("http://localhost/bn/support");
  });
});
