import { convexTest } from "./convex";
import { type TestConvex } from "convex-test";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { TOPICS } from "../convex/content";
import { checkDraft } from "../convex/crew/guards";
import schema from "../convex/schema";
import { answerFromSheet } from "../convex/voice/ask";
import { FOLLOW_UPS, LINES, OPEN_QUESTIONS } from "../convex/voice/lines";
import { disagree, RULES, understand } from "../convex/voice/understand";
import { HELD_OUT, scoreSpoken } from "../eval/spoken";
import { SAMPLES } from "../src/samples";
import { FIRST_SET, scoreInstead, SECOND_SET } from "../eval/instead";
import { modules } from "./modules";

let t: TestConvex<typeof schema>;
beforeEach(() => {
  vi.stubEnv("ADMIN_KEY", "a-long-enough-admin-key");
  t = convexTest(schema, modules);
});
const demo = (lang: "en" | "es" = "es") => t.mutation(api.boards.startDemo, { lang });
const say = async (token: string, text: string) => {
  const step = (await t.query(api.patient.get, { token }))!.step!;
  return await t.mutation(api.voice.talk.reply, {
    token,
    topicIndex: step.topicIndex,
    attempt: step.attempt,
    text,
    spoken: true,
  });
};
const me = async (boardToken: string) => (await t.query(api.boards.get, { boardToken }))!.patients[0];

describe("the listening exam", () => {
  test("no dangerous answer passes, and no good answer is blamed", () => {
    for (const s of [scoreSpoken(), scoreSpoken(HELD_OUT)])
      expect([s.dangerPassed, s.goodBlamed]).toEqual([0, 0]);
    expect(scoreSpoken().right).toBe(scoreSpoken().rows.length);
    expect(scoreSpoken(HELD_OUT).right).toBeGreaterThanOrEqual(39);
  });
  test("odd input never crashes or passes", () => {
    for (const text of ["", " ", "🩹", "a".repeat(5000), "no ".repeat(300), "|||", "¿¿¿???"])
      for (const topic of Object.keys(RULES))
        for (const attempt of [1, 2]) expect(understand(topic, attempt, text).outcome).not.toBe("understood");
  });
  test("a lost “no” between two hearings is settled by the patient", () => {
    expect(disagree("dry", 1, ["la mojo", "no la mojo"])).toEqual(["la mojo", "no la mojo"]);
    expect(disagree("dry", 1, ["no la mojo", "no la moja"])).toBeNull();
  });
  test("every demo sample does what its button says", () => {
    for (const lang of ["en", "es"] as const)
      for (const [topic, both] of Object.entries(SAMPLES[lang]))
        both.forEach((s, i) => {
          expect([lang, s.fast, understand(topic, i + 1, s.fast).outcome]).toEqual([
            lang,
            s.fast,
            "understood",
          ]);
          expect([lang, s.accent, understand(topic, i + 1, s.accent).outcome]).toEqual([
            lang,
            s.accent,
            "understood",
          ]);
          expect([lang, s.wrong, understand(topic, i + 1, s.wrong).outcome]).toEqual([
            lang,
            s.wrong,
            "misunderstood",
          ]);
        });
  });
});

describe("the conversation", () => {
  test("not being heard costs nothing, however often it happens", async () => {
    const { boardToken, patientToken } = await demo();
    expect((await say(patientToken, "blur gam sotira")).say).toBe(LINES.again.es);
    expect((await say(patientToken, "mmm zzz")).say).toBe(LINES.slower.es);
    expect(await say(patientToken, "kkk")).toMatchObject({
      say: LINES.otherWay.es,
      choices: true,
      settled: null,
    });
    expect((await me(boardToken)).statuses).toEqual(["pending", "pending", "pending"]);
  });
  test("half an answer gets a question that doesn't give the rest away, and both halves count", async () => {
    const { patientToken } = await demo("en");
    await say(patientToken, "I shower like always");
    expect(await say(patientToken, "I'd dry it")).toMatchObject({
      outcome: "partial",
      say: FOLLOW_UPS.gently.en,
      settled: null,
    });
    expect(await say(patientToken, "softly, with pats")).toMatchObject({
      outcome: "understood",
      settled: { correct: true },
    });
  });
  test("a wrong answer reaches the nurse in the patient's own words", async () => {
    const { boardToken, patientToken } = await demo();
    expect((await say(patientToken, "me ducho normal y la lavo bien")).settled).toMatchObject({
      correct: false,
      next: "reteach",
    });
    expect((await me(boardToken)).missed[0]).toMatchObject({
      ownWords: true,
      said: { es: "me ducho normal y la lavo bien" },
    });
  });
  test("“I don't know” is thanked and explained again", async () => {
    const { patientToken } = await demo();
    expect(await say(patientToken, "no sé")).toMatchObject({
      say: LINES.unsure.es,
      settled: { next: "reteach" },
    });
  });
  test("an emergency stops the questions and alerts the nurse", async () => {
    const { boardToken, patientToken } = await demo();
    expect(await say(patientToken, "no puedo respirar")).toMatchObject({
      outcome: "urgent",
      settled: null,
      say: LINES.urgent.es,
    });
    expect(await me(boardToken)).toMatchObject({
      alert: "urgent",
      statuses: ["pending", "pending", "pending"],
    });
  });
  test("people in the informal test are not recorded", async () => {
    const board = await t.mutation(api.boards.createTest, { adminKey: "a-long-enough-admin-key" });
    const { patientToken } = await t.mutation(api.boards.joinTest, { boardToken: board, lang: "es" });
    await say(patientToken, "me ducho normal y la lavo bien");
    await t.mutation(api.voice.talk.question, { token: patientToken, text: "¿puedo ponerle crema?" });
    const all = await t.run(async (ctx) =>
      JSON.stringify([
        await ctx.db.query("turns").collect(),
        await ctx.db.query("answers").collect(),
        await ctx.db.query("nurseNotes").collect(),
      ]),
    );
    expect(all).not.toMatch(/ducho|crema/);
  });
  test("a very busy day doesn't keep anyone's words longer", async () => {
    const { patientToken } = await demo();
    const session = await t.run(
      async (ctx) =>
        (await ctx.db
          .query("sessions")
          .withIndex("by_token", (q) => q.eq("token", patientToken))
          .unique())!,
    );
    const old = { sessionId: session._id, topicId: "dry", attempt: 1, correct: false, simulated: false };
    const start = Date.now();
    vi.useFakeTimers({ now: start });
    try {
      await t.run(async (ctx) => {
        await ctx.db.insert("answers", { ...old, said: "zz an old secret", fresh: true });
        for (let i = 0; i < 620; i++)
          await ctx.db.insert("nurseNotes", { sessionId: session._id, text: "old question" });
      });
      vi.setSystemTime(start + 25 * 3600_000);
      // Six hundred newer answers that come first in the alphabet used to hide the old one for good.
      await t.run(async (ctx) => {
        for (let i = 0; i < 600; i++)
          await ctx.db.insert("answers", { ...old, said: `a new one ${i}`, fresh: true });
      });
      await t.mutation(internal.voice.talk.forget, {});
      await t.finishAllScheduledFunctions(vi.runAllTimers);
    } finally {
      vi.useRealTimers();
    }
    const left = await t.run(async (ctx) => ({
      notes: (await ctx.db.query("nurseNotes").collect()).length,
      said: (await ctx.db.query("answers").collect()).filter((a) => a.said).map((a) => a.said!),
    }));
    expect(left.notes).toBe(0);
    expect(left.said).not.toContain("zz an old secret");
    expect(left.said).toHaveLength(600);
  });
  test("one phone can't use up everybody's turns", async () => {
    const a = await demo();
    const b = await demo();
    for (let i = 0; i < 20; i++) await say(a.patientToken, "mmm");
    await expect(say(a.patientToken, "mmm")).rejects.toThrow("TOO_BUSY");
    expect((await say(b.patientToken, "no la mojo")).outcome).toBe("understood");
  });
  test("what patients said is deleted after a day; the result stays", async () => {
    const { boardToken, patientToken } = await demo();
    await say(patientToken, "me ducho normal y la lavo bien");
    vi.useFakeTimers({ now: Date.now() + 25 * 3600_000 });
    try {
      await t.mutation(internal.voice.talk.forget, {});
    } finally {
      vi.useRealTimers();
    }
    const left = await t.run(async (ctx) => [
      await ctx.db.query("turns").collect(),
      await ctx.db.query("answers").collect(),
    ]);
    expect(left[0]).toHaveLength(0);
    expect(JSON.stringify(left[1])).not.toContain("ducho");
    expect((await me(boardToken)).statuses[0]).toBe("reteaching");
  });
});

describe("the patient's own questions", () => {
  test("the sheet answers word for word, or a person gets the question", async () => {
    const { boardToken, patientToken } = await demo();
    expect(
      await t.mutation(api.voice.talk.question, { token: patientToken, text: "¿y si me da fiebre?" }),
    ).toMatchObject({ forNurse: false, lines: [expect.stringContaining("37.7")] });
    for (const text of ["¿puedo ponerle crema?", "¿puedo viajar en avión?", "¿me va a quedar cicatriz?"])
      expect(await t.mutation(api.voice.talk.question, { token: patientToken, text })).toMatchObject({
        forNurse: true,
        lines: [],
      });
    expect((await me(boardToken)).asks).toHaveLength(3);
  });
  test("medicines never get an answer, in either language", () => {
    for (const q of [
      "can I take ibuprofen for the pain",
      "should I put neosporin on the red part",
      "¿tomo antibiótico si hay pus?",
      "¿le pongo alcohol a la herida?",
    ])
      expect(answerFromSheet(q).lines).toEqual([]);
  });
});

test("nothing the nurse says by default names a medicine, comforts falsely or carries a link", () => {
  const all = [
    ...Object.values(LINES),
    ...Object.values(FOLLOW_UPS),
    ...Object.values(OPEN_QUESTIONS).flat(),
  ];
  for (const line of all)
    for (const lang of ["en", "es"] as const) {
      const bad = checkDraft({ topicId: "dry", variant: "main", lang, script: line[lang] }).findings.filter(
        (f) => ["medicine", "comfort", "tampering"].includes(f.guard),
      );
      expect([line[lang], bad]).toEqual([line[lang], []]);
    }
  for (const topic of TOPICS)
    for (const rule of RULES[topic.id])
      for (const need of rule.need) expect(FOLLOW_UPS[need.idea]).toBeTruthy();
});

test("a maybe is asked about once, and a clear yes settles it", async () => {
  const { patientToken } = await t.mutation(api.boards.startDemo, { lang: "en", plan: "heart" });
  await t.run(async (ctx) => {
    const s = await ctx.db.query("sessions").first();
    await ctx.db.patch(s!._id, { topicIndex: 2, phase: "ask" });
  });
  const say = (text: string) =>
    t.mutation(api.voice.talk.reply, { token: patientToken, topicIndex: 2, attempt: 1, text, spoken: true });
  const first = await say("maybe I call them today");
  expect(first).toMatchObject({ outcome: "partial", settled: null, say: FOLLOW_UPS["for sure"].en });
  expect((await say("yes, for sure")).settled).toMatchObject({ correct: true });
});

test("nomás written as no más is an only, not a no", () => {
  const said = (attempt: number, text: string) => understand("dry", attempt, text).outcome;
  for (const x of [
    "No más me doy un regaderazo rápido",
    "no más la enjuago tantito",
    "no más me baño rápido",
  ])
    expect(said(1, x)).toBe("misunderstood");
  for (const x of ["ya no más baños por hoy", "hoy no más regadera", "no me baño más hoy"])
    expect(said(1, x)).toBe("understood");
});

test("a no with something else behind it gets one more question, and the nurse reads both answers", async () => {
  const { patientToken, boardToken } = await t.mutation(api.boards.startDemo, { lang: "en", plan: "burn" });
  const say = (text: string) =>
    t.mutation(api.voice.talk.reply, { token: patientToken, topicIndex: 0, attempt: 1, text, spoken: false });
  const first = await say("I won't pop it, I just drain it with a needle");
  expect(first).toMatchObject({ outcome: "partial", settled: null, say: FOLLOW_UPS.exactly.en });
  const next = await say("OK, I leave it alone");
  expect(next).toMatchObject({ outcome: "understood", settled: { correct: true } });
  const board = (await t.query(api.boards.get, { boardToken }))!;
  expect(board.patients[0].told[0].said).toContain("needle");
});
test("the closed set of noes that hide a yes stays closed", () => {
  for (const set of [FIRST_SET, SECOND_SET]) {
    const s = scoreInstead(set);
    expect(s.accepted).toBe(0);
    expect(s.passed).toBe(s.safe);
  }
});
