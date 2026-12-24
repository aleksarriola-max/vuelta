import { convexTest } from "./convex";
import { type TestConvex } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { evidence } from "../convex/voice/evidence";
import { LINES } from "../convex/voice/lines";
import { louder } from "../convex/voice/louder";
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

test("a lent voice is used in both languages, named, and forgotten when she takes it back", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "secret-key");
  vi.stubEnv("NURSE_VOICE", "rosa-1|Rosa|es");
  expect(await t.query(api.voice.speech.nurse, {})).toEqual({ name: "Rosa", speaks: "es" });
  await t.action(api.voice.speech.say, { text: LINES.hello.en, lang: "en" });
  expect(calls[0].body).toMatchObject({ voice_id: "rosa-1", language: "English" });
  const kept = () => t.run((ctx) => ctx.db.query("voiceLines").collect());
  expect((await kept()).length).toBe(1);
  await t.mutation(internal.voice.speech.forgetVoice, {});
  expect((await kept()).length).toBe(1);
  vi.stubEnv("NURSE_VOICE", "off");
  expect(await t.query(api.voice.speech.nurse, {})).toBeNull();
  await t.mutation(internal.voice.speech.forgetVoice, {});
  expect(await kept()).toEqual([]);
});

test("if her voice stops working, Alma's own speaks", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "secret-key");
  vi.stubEnv("NURSE_VOICE", "rosa-1|Rosa|es");
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) =>
    JSON.parse(String(init.body)).voice_id === "rosa-1"
      ? new Response("voice_expired", { status: 403 })
      : new Response("sound", { headers: { "content-type": "audio/mpeg" } }),
  );
  expect(await t.action(api.voice.speech.say, { text: LINES.hello.en, lang: "en" })).toBeTruthy();
});

test("Alma learns every written line once, and rests when the service says no", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "secret-key");
  const kept = () => t.run((ctx) => ctx.db.query("voiceLines").collect());
  await t.action(internal.voice.speech.rehearse, {});
  await t.action(internal.voice.speech.rehearse, {});
  expect(new Set((await kept()).map((r) => r.key)).size).toBe(8);
  expect(calls.length).toBe(8);
  // One made before we raised the volume is raised, not bought again.
  const [first] = await kept();
  await t.run((ctx) => ctx.db.patch(first._id, { raised: undefined }));
  await t.action(internal.voice.speech.rehearse, {});
  expect(calls.length).toBe(11);
  expect((await kept()).find((r) => r.key === first.key)?.raised).toBe(5);
  let asked = 0;
  vi.stubGlobal("fetch", async () => {
    asked++;
    return new Response("slow down", { status: 429 });
  });
  await t.action(internal.voice.speech.rehearse, {});
  expect(asked).toBe(1);
});

test("a sound that isn't the MP3 we asked for is left alone", () => {
  const other = new TextEncoder().encode("RIFF something else entirely");
  expect(louder(other, 5)).toEqual(other);
});
