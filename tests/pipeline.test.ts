import { convexTest } from "./convex";
import { type TestConvex } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { fakeHedra, signedWebhook } from "./fakeHedra";
import { modules } from "./modules";
import { SHOWCASE } from "../convex/showcaseScripts";

const adminKey = "a-long-enough-admin-key";
const slot = { topicId: "dry", variant: "main", lang: "en", resolution: "540p" } as const;
let t: TestConvex<typeof schema>;
let hedra: ReturnType<typeof fakeHedra>;

const settle = () => t.finishAllScheduledFunctions(vi.runAllTimers);
const jobs = () => t.run((ctx) => ctx.db.query("jobs").collect());
const approveAll = async () => {
  for (const j of await jobs())
    if (j.kind === "video") await t.mutation(api.admin.approve, { adminKey, id: j._id, approved: true });
};
const shownVideo = async () => {
  const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
  return (await t.query(api.patient.get, { token: patientToken }))!.step!.videoUrl;
};
const budget = async () => (await t.run((ctx) => ctx.db.query("budget").first()))!;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubEnv("ADMIN_KEY", adminKey);
  vi.stubEnv("HEDRA_API_KEY", "test:secret");
  vi.stubEnv("HEDRA_GENERATION", "on");
  vi.stubEnv("CONVEX_SITE_URL", "https://site.example");
  hedra = fakeHedra();
  t = convexTest(schema, modules);
  await t.mutation(api.admin.setVoices, { adminKey, voiceEn: "voice_en", voiceEs: "voice_es" });
  await t.run(async (ctx) => {
    const row = (await ctx.db.query("settings").first())!;
    await ctx.db.patch(row._id, { portraitId: await ctx.storage.store(new Blob(["face"])) });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("showcase clips", () => {
  const make = (topicId: string) =>
    t.action(api.admin.makeClip, { adminKey, topicId, variant: "main", lang: "en", resolution: "720p" });
  const listed = () => t.query(api.results.showcase, {});

  test("four clips with the exact words, public only after approval, patient clips untouched", async () => {
    for (const s of SHOWCASE) {
      await make(s.id);
      await settle();
    }
    expect(hedra.submits.filter((s) => s.model === "elevenlabs-v3").map((s) => s.body.input.text)).toEqual(
      SHOWCASE.map((s) => s.script),
    );
    expect(SHOWCASE[3].script).toContain(
      "in real time. Discharge is not finished when paper is handed over. It is finished when the clinic knows what still needs a human call.",
    );
    expect(await listed()).toEqual([]);
    const bench = await t.query(api.results.showcaseBench, {});
    expect(bench.clips.map((c) => [c.state, c.resolution, c.videoMicros, c.allMicros, c.approved])).toEqual(
      SHOWCASE.map(() => ["ready", "720p", 200_000, 400_000, false]),
    );
    expect(bench).toMatchObject({ spentMicros: 1_600_000, reservedMicros: 0 });
    expect(JSON.stringify(bench)).not.toMatch(/https?:/);
    await approveAll();
    expect((await listed()).map((c) => [c.id, c.script, !!c.url])).toEqual(
      SHOWCASE.map((s) => [s.id, s.script, true]),
    );
    expect(await shownVideo()).toBeNull();
  });

  test("they stop at $5 even when the general limit has room", async () => {
    hedra.price = 3;
    hedra.cost = 3;
    expect(await make("showcase-1")).toMatchObject({ outcome: "created" });
    await settle();
    expect(await make("showcase-2")).toEqual({ outcome: "over_limit" });
    expect(await budget()).toMatchObject({ spentMicros: 3_000_000, reservedMicros: 0 });
  });
});

describe("making a clip", () => {
  test("voice, then video, both copied into Convex, with real cost recorded", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    expect((await jobs()).map((j) => [j.kind, j.state, !!j.storageId])).toEqual([
      ["audio", "ready", true],
      ["video", "ready", true],
    ]);
    expect(await budget()).toMatchObject({ reservedMicros: 0, spentMicros: 400_000 });
    expect(hedra.submits.map((s) => s.model)).toEqual(["elevenlabs-v3", "hedra-avatar"]);
    expect(hedra.submits[1].body.webhook).toBe("https://site.example/api/hedra-webhook");
    expect(hedra.downloadsWithKey).toBe(0);
  });

  test("the same clip twice is made once", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    expect(hedra.submits).toHaveLength(2);
  });

  test("a second resolution reuses the voice", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await t.action(api.admin.makeClip, { adminKey, ...slot, resolution: "720p" });
    await settle();
    expect(hedra.submits.map((s) => s.model)).toEqual(["elevenlabs-v3", "hedra-avatar", "hedra-avatar"]);
  });

  test("no Hedra file address is left in the database", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    const everything = JSON.stringify(
      await t.run(async (ctx) => [
        await ctx.db.query("jobs").collect(),
        await ctx.db.query("settings").collect(),
      ]),
    );
    expect(everything).not.toMatch(/files\.example|https?:/);
  });

  test("the patient's video still loads when Hedra is down", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await approveAll();
    hedra.down = true;
    const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
    expect((await t.query(api.patient.get, { token: patientToken }))!.step!.videoUrl).toBeTruthy();
  });

  test("a video made for older words is never shown", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await approveAll();
    await t.run(async (ctx) => {
      for (const j of await ctx.db.query("jobs").collect())
        await ctx.db.patch(j._id, { script: `${j.script} old` });
    });
    const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
    expect((await t.query(api.patient.get, { token: patientToken }))!.step!.videoUrl).toBeNull();
  });
});

describe("review", () => {
  beforeEach(async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
  });

  test("patients never see a video nobody approved", async () => {
    expect(await shownVideo()).toBeNull();
    await approveAll();
    expect(await shownVideo()).toBeTruthy();
  });

  test("a bad video can be made again, keeps the voice, and needs approval again", async () => {
    await approveAll();
    const video = (await jobs()).find((j) => j.kind === "video")!;
    await t.mutation(api.admin.retire, { adminKey, what: "video", id: video._id });
    expect(await shownVideo()).toBeNull();
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    expect(hedra.submits.map((s) => s.model)).toEqual(["elevenlabs-v3", "hedra-avatar", "hedra-avatar"]);
    expect(new Set(hedra.submits.map((s) => s.key)).size).toBe(3);
    expect(await shownVideo()).toBeNull();
    expect((await budget()).spentMicros).toBe(600_000);
  });

  test("a bad voice replaces the voice and the video", async () => {
    const video = (await jobs()).find((j) => j.kind === "video")!;
    await t.mutation(api.admin.retire, { adminKey, what: "voice", id: video._id });
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    expect(hedra.submits.map((s) => s.model)).toEqual([
      "elevenlabs-v3",
      "hedra-avatar",
      "elevenlabs-v3",
      "hedra-avatar",
    ]);
  });
});

test("a different presenter can be made", async () => {
  for (let i = 0; i < 2; i++) {
    await t.action(api.admin.makePortrait, { adminKey });
    await settle();
    await t.mutation(api.admin.retire, { adminKey, what: "portrait" });
  }
  expect(hedra.submits.map((s) => s.model)).toEqual(["gpt-image-2", "gpt-image-2"]);
});

test("Alma can present without buying a portrait", async () => {
  const before = await t.run(async (ctx) => (await ctx.db.query("settings").first())!.portraitId);
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
    String(url) === "https://site.example/felt/alma.png"
      ? Promise.resolve(new Response("png", { headers: { "content-type": "image/png" } }))
      : real(url, init),
  );
  await t.action(api.admin.useAlma, { adminKey });
  const after = await t.run(async (ctx) => (await ctx.db.query("settings").first())!.portraitId);
  expect(after).not.toBe(before);
  expect(hedra.submits).toEqual([]);
  await expect(t.action(api.admin.useAlma, { adminKey: "wrong" })).rejects.toThrow();
});

describe("money", () => {
  const reserve = (cacheKey: string, estimateMicros: number) =>
    t.mutation(internal.jobs.reserve, {
      kind: "audio",
      cacheKey,
      model: "m",
      label: "x",
      estimateMicros,
      requestBody: "{}",
    });

  test("two reservations at once cannot pass $8 together", async () => {
    const both = await Promise.all([reserve("a", 5_000_000), reserve("b", 5_000_000)]);
    expect(both.map((r) => r.outcome).sort()).toEqual(["created", "over_limit"]);
    expect((await budget()).reservedMicros).toBe(5_000_000);
  });

  test("two requests for the same thing create one job", async () => {
    const both = await Promise.all([reserve("a", 1), reserve("a", 1)]);
    expect(both.map((r) => r.outcome).sort()).toEqual(["created", "exists"]);
  });

  test("over the limit, nothing is submitted", async () => {
    hedra.price = 8.01;
    expect(await t.action(api.admin.makeClip, { adminKey, ...slot })).toEqual({ outcome: "over_limit" });
    expect(hedra.submits).toHaveLength(0);
  });

  test("a refused submit gives the money back", async () => {
    hedra.submitMode = "refuse";
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    expect(await budget()).toMatchObject({ reservedMicros: 0, spentMicros: 0 });
    expect((await jobs())[0]).toMatchObject({
      state: "failed",
      error: expect.stringContaining("INSUFFICIENT_BALANCE"),
    });
  });

  test("a lost answer keeps the money aside, and resending uses the same key", async () => {
    hedra.submitMode = "drop";
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    const [job] = await jobs();
    expect(job.state).toBe("uncertain");
    expect((await budget()).reservedMicros).toBe(250_000);
    hedra.submitMode = "ok";
    await t.action(api.admin.resend, { adminKey, id: job._id });
    await settle();
    const [first, second] = hedra.submits;
    expect(second.key).toBe(first.key);
    expect(second.body).toEqual(first.body);
    expect((await jobs())[0].state).toBe("ready");
  });

  test("a failed job releases its reservation", async () => {
    hedra.jobStatus = "FAILED";
    hedra.cost = 0;
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    expect((await jobs())[0].state).toBe("failed");
    expect(await budget()).toMatchObject({ reservedMicros: 0, spentMicros: 0 });
  });

  test("visitors cannot generate, and other deployments cannot either", async () => {
    await expect(t.action(api.admin.makeClip, { adminKey: "guess", ...slot })).rejects.toThrow();
    vi.stubEnv("HEDRA_GENERATION", "");
    expect(await t.action(api.admin.makeClip, { adminKey, ...slot })).toMatchObject({ outcome: "refused" });
    expect(hedra.submits).toHaveLength(0);
  });
});

describe("webhook", () => {
  const post = async (init: Awaited<ReturnType<typeof signedWebhook>>) =>
    (await t.fetch("/hedra-webhook", init)).status;
  beforeEach(async () => {
    hedra.jobStatus = "IN_PROGRESS";
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    hedra.jobStatus = "COMPLETED";
  });

  test("a signed message finishes the job, and a repeat changes nothing", async () => {
    const message = await signedWebhook("job_1");
    expect(await post(message)).toBe(200);
    expect(await post(message)).toBe(200);
    await settle();
    expect((await jobs()).filter((j) => j.kind === "audio")).toHaveLength(1);
    expect((await budget()).spentMicros).toBe(400_000);
    expect((await jobs())[0].webhookAt).toBeTypeOf("number");
  });

  test("forged, changed and stale messages are refused", async () => {
    const good = await signedWebhook("job_1");
    expect(
      await post({ ...good, headers: { ...good.headers, "X-Hedra-Webhook-Signature": "00".repeat(64) } }),
    ).toBe(401);
    expect(await post(await signedWebhook("job_1", { tamper: true }))).toBe(401);
    expect(await post(await signedWebhook("job_1", { at: Date.now() - 10 * 60_000 }))).toBe(401);
    expect((await jobs())[0].state).toBe("running");
  });
});

describe("the nurse's own voice", () => {
  const sample = (type = "audio/mp4") => t.run((ctx) => ctx.storage.store(new Blob(["hello"], { type })));
  const nurse = { name: "Rosa", speaks: "en" } as const;
  const clone = async (sampleId: Awaited<ReturnType<typeof sample>>) =>
    await t.action(api.admin.cloneNurse, { adminKey, sampleId, nurse, agreed: true });

  test("one recording lets Alma speak both languages with it, and the recording is deleted", async () => {
    const sampleId = await sample();
    expect((await clone(sampleId)).outcome).toBe("created");
    await settle();
    expect(await t.run((ctx) => ctx.storage.get(sampleId))).toBeNull();
    await t.action(api.admin.makeClip, { adminKey, ...slot, lang: "es" });
    await settle();
    await approveAll();
    expect(hedra.submits.map((s) => [s.model, s.body.input.voice_id, s.body.input.language])).toEqual([
      ["elevenlabs-voice-clone", undefined, undefined],
      ["elevenlabs-v3", "voice_nurse", "es"],
      ["hedra-avatar", undefined, undefined],
    ]);
    const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "es" });
    const step = (await t.query(api.patient.get, { token: patientToken }))!.step!;
    expect(step.nurseVoice).toEqual({ name: "Rosa", speaks: "en" });
  });

  test("a clip made with another voice never claims to be hers", async () => {
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await approveAll();
    await clone(await sample());
    await settle();
    const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
    expect((await t.query(api.patient.get, { token: patientToken }))!.step).toMatchObject({
      nurseVoice: null,
    });
  });

  test("if she changes her mind, her clips disappear at once", async () => {
    await clone(await sample());
    await settle();
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    await approveAll();
    expect(await shownVideo()).toBeTruthy();
    await t.mutation(api.admin.forgetNurse, { adminKey });
    expect(await shownVideo()).toBeNull();
  });

  test("nothing is sent for a file that isn't a recording, or over the limit, and it isn't kept", async () => {
    const picture = await sample("image/png");
    expect((await clone(picture)).outcome).toBe("refused");
    hedra.price = 9;
    const pricey = await sample();
    expect((await clone(pricey)).outcome).toBe("over_limit");
    for (const id of [picture, pricey]) expect(await t.run((ctx) => ctx.storage.get(id))).toBeNull();
    expect(hedra.submits).toHaveLength(0);
  });

  test("the Hedra figures come from finished jobs only", async () => {
    expect(await t.query(api.results.hedraBench, {})).toMatchObject({ made: 0, medianMs: null });
    await t.action(api.admin.makeClip, { adminKey, ...slot });
    await settle();
    const b = await t.query(api.results.hedraBench, {});
    expect(b).toMatchObject({ made: 1, failed: 0, billed: 1, microsPerSecond: 25_000 });
    expect(b.medianMs).toBeGreaterThan(0);
  });
});
