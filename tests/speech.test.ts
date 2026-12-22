import { convexTest, type TestConvex } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";
import { evidence } from "../convex/voice/evidence";
import { LINES } from "../convex/voice/lines";
import { compare } from "../eval/baseline";
import { HELD_OUT, SPOKEN } from "../eval/spoken";
import { modules } from "./modules";

let t: TestConvex<typeof schema>;
let calls: { url: string; body: any; key: string | null }[];
beforeEach(() => {
  t = convexTest(schema, modules);
  calls = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({
      url: String(url),
      body: JSON.parse(String(init.body)),
      key: new Headers(init.headers).get("authorization"),
    });
    return String(url).includes("token")
      ? new Response(JSON.stringify({ token: "short-lived" }))
      : new Response("sound", { headers: { "content-type": "audio/mpeg" } });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("without a key everything falls back to the browser", async () => {
  expect(await t.query(api.voice.speech.ready, {})).toBe(false);
  expect(await t.action(api.voice.speech.pass, {})).toBeNull();
  expect(await t.action(api.voice.speech.say, { text: LINES.hello.en, lang: "en" })).toBeNull();
  expect(calls).toEqual([]);
});

test("the browser gets a short pass, never the key", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "secret-key");
  const url = (await t.action(api.voice.speech.pass, {}))!;
  expect(url).toContain("token=short-lived");
  expect(url).not.toContain("secret-key");
  expect(calls[0].body.max_session_duration_seconds).toBeLessThanOrEqual(90);
  await expect(t.action(api.voice.speech.pass, { token: "not-a-session" })).rejects.toThrow();
});

test("Alma only says written lines, and each is made once", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "secret-key");
  expect(await t.action(api.voice.speech.say, { text: "Take two pills.", lang: "en" })).toBeNull();
  expect(calls).toEqual([]);
  await t.action(api.voice.speech.say, { text: LINES.hello.es, lang: "es" });
  await t.action(api.voice.speech.say, { text: LINES.hello.es, lang: "es" });
  expect(calls.length).toBe(1);
  expect(calls[0].body.language).toBe("Spanish");
});

test("the thread goes under the patient's own words", () => {
  const all = (p: ReturnType<typeof evidence>) => p.map((x) => x.text).join(" ");
  for (const x of [...SPOKEN, ...HELD_OUT]) {
    const p = evidence(x.topicId, x.attempt, x.said);
    expect(all(p)).toBe(x.said.trim().split(/\s+/).join(" "));
    if (x.want === "understood") expect(p.some((q) => q.kind === "good")).toBe(true);
    if (x.want === "understood") expect(p.some((q) => q.kind === "bad")).toBe(false);
    if (x.want === "misunderstood") expect(p.some((q) => q.kind === "bad")).toBe(true);
  }
});

test("looking for words alone lets dangerous answers through", () => {
  const c = compare([...SPOKEN, ...HELD_OUT]);
  expect(c.ours.danger).toBe(0);
  expect(c.words.danger).toBeGreaterThan(0);
});
