import { convexTest } from "./convex";
import { type TestConvex } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { TOPICS } from "../convex/content";
import { checkDraft, seal } from "../convex/crew/guards";
import schema from "../convex/schema";
import { score } from "../eval/score";
import { modules } from "./modules";

const adminKey = "a-long-enough-admin-key";
const slot = { topicId: "call", variant: "main", lang: "en" } as const;
let t: TestConvex<typeof schema>;
let answers: string[];
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("ADMIN_KEY", adminKey);
  vi.stubEnv("HEDRA_API_KEY", "test:secret");
  vi.stubEnv("HEDRA_GENERATION", "on");
  answers = [];
  vi.stubGlobal("fetch", async (url: string) => {
    const json = (x: unknown) => new Response(JSON.stringify(x));
    if (url.endsWith("/chat/completions"))
      return json({ id: "job_c", choices: [{ message: { content: answers.shift() } }] });
    if (url.includes("/jobs/")) return json({ status: "COMPLETED", cost: 0.001 });
    return json({ chat: { pricing: { usd_per_1m_input_tokens: 1, usd_per_1m_output_tokens: 3 } } });
  });
  t = convexTest(schema, modules);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const settle = () => t.finishAllScheduledFunctions(vi.runAllTimers);
const read = async (token: string) => (await t.query(api.crew.run.get, { token }))!;
const trail = async (token: string) => (await read(token)).steps.map((s) => `${s.agent}:${s.result}`);

describe("the crew", () => {
  test("a clean draft reaches a person and waits there", async () => {
    const token = await t.mutation(api.crew.run.start, slot);
    await settle();
    expect(await trail(token)).toEqual([
      "reader:done",
      "writer:done",
      "verifier:done",
      "examiner:done",
      "person:waiting",
    ]);
    await t.mutation(api.crew.run.decide, { token, approve: true });
    const run = await read(token);
    expect(run.state).toBe("approved");
    expect(run.seal).toBe(await seal("call", "main", "en", run.draft));
  });

  test("every planted mistake, on every topic and language, is stopped and rewritten", async () => {
    for (const fault of ["number", "medicine", "softer"] as const)
      for (const { id: topicId } of TOPICS)
        for (const lang of ["en", "es"] as const) {
          const token = await t.mutation(api.crew.run.start, { topicId, lang, variant: "main", fault });
          await settle();
          const steps = await trail(token);
          expect([fault, topicId, lang, steps[2], steps.at(-1)]).toEqual([
            fault,
            topicId,
            lang,
            "verifier:blocked",
            "person:waiting",
          ]);
        }
  }, 20_000);

  test("a rejected draft is never sealed", async () => {
    const token = await t.mutation(api.crew.run.start, slot);
    await settle();
    await t.mutation(api.crew.run.decide, { token, approve: false });
    expect(await read(token)).toMatchObject({ state: "rejected", seal: null });
  });

  test("a model that keeps writing unsafe words runs out of tries", async () => {
    answers = Array(3).fill(
      JSON.stringify({
        sentences: [
          {
            text: "If you see pus or the wound opens, take an antibiotic and wait until tomorrow.",
            cites: [6],
          },
        ],
      }),
    );
    const token = await t.mutation(api.crew.run.startModel, { adminKey, ...slot });
    await settle();
    expect(await read(token)).toMatchObject({ state: "stopped", tries: 3 });
    const budget = await t.run((ctx) => ctx.db.query("budget").first());
    expect(budget).toMatchObject({ reservedMicros: 0, spentMicros: 3000 });
  });

  test("a model's false citation is caught, then its fixed draft goes through the skeptic to a person", async () => {
    const good = [
      { text: "If you see pus or a fever, call the clinic right away.", cites: [6, 7] },
      { text: "Call too if the wound opens.", cites: [8] },
    ];
    answers = [
      JSON.stringify({ sentences: [good[0], { ...good[1], cites: [9] }] }),
      JSON.stringify({ sentences: good }),
      JSON.stringify({ objection: null }),
    ];
    const token = await t.mutation(api.crew.run.startModel, { adminKey, ...slot });
    await settle();
    expect(await trail(token)).toEqual([
      "reader:done",
      "writer:done",
      "verifier:blocked",
      "writer:done",
      "verifier:done",
      "examiner:done",
      "skeptic:done",
      "person:waiting",
    ]);
    await expect(t.mutation(api.crew.run.decide, { token, approve: true })).rejects.toThrow();
    await t.mutation(api.crew.run.decide, { token, approve: true, adminKey });
    expect(await t.query(api.crew.run.modelRuns, {})).toHaveLength(1);
  });

  test("visitors cannot use the paid model", async () => {
    await expect(t.mutation(api.crew.run.startModel, { adminKey: "guess", ...slot })).rejects.toThrow();
  });
});

describe("guardrails", () => {
  test("quality gate: no safe draft is stopped, and the known misses don't grow", () => {
    const s = score();
    expect(s.falseAlarms).toBe(0);
    expect(s.missed.map((r) => r.id)).toEqual(["P10", "P11", "P19", "P42"]);
  });
  test("changing one character changes the seal", async () => {
    expect(await seal("dry", "main", "en", "48 hours")).not.toBe(await seal("dry", "main", "en", "49 hours"));
  });
  test("strange input doesn't break the checks", () => {
    for (const script of ["", "...", "🩹🩹", "((((", "a".repeat(5000), "¿¡?!"])
      expect(checkDraft({ topicId: "dry", lang: "en", variant: "main", script }).ok).toBe(false);
  });
});
