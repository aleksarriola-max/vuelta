import { convexTest } from "convex-test";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { topicsOf } from "../convex/care/checks";
import schema from "../convex/schema";
import { modules } from "./modules";

let t: ReturnType<typeof convexTest>;
beforeEach(() => {
  t = convexTest(schema, modules);
});

/** One patient who answered every part right. */
async function ready(plan = "ankle") {
  const d = await t.mutation(api.boards.startDemo, { lang: "en", plan });
  for (let i = 0; i < 3; i++) await pick(d.patientToken, plan, true);
  return { ...d, plan };
}
async function pick(token: string, plan: string, right: boolean) {
  const { step } = (await t.query(api.patient.get, { token }))!;
  const options = topicsOf(plan)[step!.topicIndex].questions[step!.attempt - 1].options;
  await t.mutation(api.patient.answer, {
    token,
    topicIndex: step!.topicIndex,
    attempt: step!.attempt,
    choice: options.findIndex((o) => o.correct === right),
  });
}
const row = async (boardToken: string, i = 0) => (await t.query(api.boards.get, { boardToken }))!.patients[i];

describe("the thread home", () => {
  test("nobody goes home before finishing with Alma", async () => {
    const d = await t.mutation(api.boards.startDemo, { lang: "en" });
    await expect(t.mutation(api.home.start, { token: d.patientToken, shares: true })).rejects.toThrow(
      "NOT_FINISHED",
    );
  });

  test("without permission the nurse sees nothing, and nothing is kept", async () => {
    const { boardToken, patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: false });
    await expect(t.mutation(api.home.tell, { token, how: "worse" })).rejects.toThrow("NOT_SHARED");
    await expect(t.mutation(api.home.check, { token, result: "call" })).rejects.toThrow("NOT_SHARED");
    expect((await row(boardToken)).home).toMatchObject({ shares: false, feels: null, check: null, news: [] });
  });

  test("feeling worse or forgetting when to call reaches the nurse, and she settles it", async () => {
    const { boardToken, patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: true });
    await t.mutation(api.home.tell, { token, how: "worse" });
    await t.mutation(api.home.check, { token, result: "call" });
    expect((await row(boardToken)).home!.news).toEqual(["worse", "forgot"]);
    await t.mutation(api.home.talked, { boardToken, patientToken: token });
    const after = (await row(boardToken)).home!;
    expect(after.news).toEqual([]);
    expect(after.talkedAt).toBeTypeOf("number");
    // What the patient said isn't rewritten.
    expect(after.feels).toBe("worse");
    expect(after.check).toBe("call");
  });

  test("feeling better again takes the worry away by itself", async () => {
    const { boardToken, patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: true });
    await t.mutation(api.home.tell, { token, how: "worse" });
    await t.mutation(api.home.tell, { token, how: "better" });
    expect((await row(boardToken)).home!.news).toEqual([]);
    expect((await t.query(api.home.get, { token }))!.felt).toEqual([{ day: 0, how: "better" }]);
  });

  test("stopping deletes what was shared and closes the family's link", async () => {
    const { boardToken, patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: true });
    await t.mutation(api.home.tell, { token, how: "worse" });
    const family = (await t.mutation(api.home.invite, { token, on: true }))!;
    expect(await t.query(api.home.forFamily, { family })).not.toBeNull();
    await t.mutation(api.home.share, { token, on: false });
    expect(await t.query(api.home.forFamily, { family })).toBeNull();
    const kept = await t.run(async (ctx) => (await ctx.db.query("homes").collect())[0]);
    expect(kept).toMatchObject({ shares: false, felt: [], open: [] });
    expect(kept.check).toBeUndefined();
    expect((await row(boardToken)).home!.news).toEqual([]);
  });

  test("a new family link closes the old one, and neither opens the patient's page", async () => {
    const { patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: true });
    const one = (await t.mutation(api.home.invite, { token, on: true }))!;
    const two = (await t.mutation(api.home.invite, { token, on: true }))!;
    expect(await t.query(api.home.forFamily, { family: one })).toBeNull();
    const seen = (await t.query(api.home.forFamily, { family: two }))!;
    expect(JSON.stringify(seen)).not.toContain(token);
    expect(await t.query(api.patient.get, { token: two })).toBeNull();
  });

  test("a worried relative reaches the nurse only if the patient shares", async () => {
    const { boardToken, patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: false });
    const family = (await t.mutation(api.home.invite, { token, on: true }))!;
    expect(await t.mutation(api.home.worry, { family })).toEqual({ reached: false });
    expect((await row(boardToken)).home!.news).toEqual([]);
    await t.mutation(api.home.share, { token, on: true });
    expect(await t.mutation(api.home.worry, { family })).toEqual({ reached: true });
    expect((await row(boardToken)).home!.news).toEqual(["worried"]);
  });

  test("another board can't settle or read this one", async () => {
    const a = await ready();
    const b = await ready();
    await t.mutation(api.home.start, { token: a.patientToken, shares: true });
    await t.mutation(api.home.tell, { token: a.patientToken, how: "worse" });
    await expect(
      t.mutation(api.home.talked, { boardToken: b.boardToken, patientToken: a.patientToken }),
    ).rejects.toThrow("PATIENT_NOT_FOUND");
  });

  test("a person's words never get here: only fixed results are accepted", async () => {
    const { patientToken: token } = await ready();
    await t.mutation(api.home.start, { token, shares: true });
    await expect(t.mutation(api.home.tell, { token, how: "my leg hurts" as "worse" })).rejects.toThrow();
  });

  test("home results are deleted after 30 days, and at once with the board", async () => {
    vi.useFakeTimers({ now: Date.now() });
    try {
      const a = await ready();
      await t.mutation(api.home.start, { token: a.patientToken, shares: true });
      vi.setSystemTime(Date.now() + 29 * 86_400_000);
      await t.mutation(internal.voice.talk.forget, {});
      expect(await t.query(api.home.get, { token: a.patientToken })).not.toBeNull();
      const b = await ready();
      await t.mutation(api.home.start, { token: b.patientToken, shares: true });
      vi.setSystemTime(Date.now() + 2 * 86_400_000);
      await t.mutation(internal.voice.talk.forget, {});
      expect(await t.query(api.home.get, { token: a.patientToken })).toBeNull();
      expect(await t.query(api.home.get, { token: b.patientToken })).not.toBeNull();
      await t.mutation(api.boards.erase, { boardToken: b.boardToken });
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      expect(await t.run(async (ctx) => (await ctx.db.query("homes").collect()).length)).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("two days later", () => {
  test("pretend patients write from home; a real one is never answered for", async () => {
    vi.useFakeTimers();
    try {
      const { boardToken, patientToken } = await ready();
      await t.mutation(api.boards.busyEvening, { boardToken, lang: "en" });
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      await t.mutation(api.home.start, { token: patientToken, shares: true });
      expect(await t.mutation(api.home.twoDaysLater, { boardToken })).toBe(8);
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      const { patients } = (await t.query(api.boards.get, { boardToken }))!;
      expect(patients[0].home).toMatchObject({ skipped: 2, feels: null, check: null, news: [] });
      const news = patients.slice(1).flatMap((p) => p.home?.news ?? []);
      expect(new Set(news)).toEqual(new Set(["worse", "forgot", "worried"]));

      const seen = (await t.query(api.home.lessons, { boardToken }))!;
      expect(seen.total.one + seen.total.two + seen.total.person).toBe(seen.total.people);
      expect(seen.total.faded).toBeGreaterThan(0);
      for (const p of patients) expect(JSON.stringify(seen)).not.toContain(p.name);
    } finally {
      vi.useRealTimers();
    }
  });
});

test("the doctor puts the second explanation first, and the next patient gets it", async () => {
  const { boardToken } = await t.mutation(api.boards.startDemo, { lang: "en", plan: "ankle" });
  const topic = topicsOf("ankle")[0];
  await t.mutation(api.home.beginWith, { boardToken, topicId: topic.id, second: true });
  const { patientToken: token } = await t.mutation(api.boards.addPatient, {
    boardToken,
    lang: "en",
    plan: "ankle",
  });
  expect((await t.query(api.patient.get, { token }))!.step!.script).toBe(topic.scripts.reteach.en);
  await pick(token, "ankle", false);
  expect((await t.query(api.patient.get, { token }))!.step!.script).toBe(topic.scripts.main.en);
  // The question still follows the attempt, so the second one is always new.
  expect((await t.query(api.patient.get, { token }))!.step!.prompt).toBe(topic.questions[1].prompt.en);
  await expect(t.mutation(api.home.beginWith, { boardToken, topicId: "nope", second: true })).rejects.toThrow(
    "UNKNOWN_PART",
  );
});

test("starting over keeps what the doctor chose, and nothing about the patients", async () => {
  const { boardToken } = await t.mutation(api.boards.startDemo, { lang: "en", plan: "ankle" });
  const topic = topicsOf("ankle")[0];
  await t.mutation(api.home.beginWith, { boardToken, topicId: topic.id, second: true });
  const next = await t.mutation(api.boards.startDemo, { lang: "en", plan: "ankle", after: boardToken });
  expect(next.boardToken).not.toBe(boardToken);
  expect((await t.query(api.patient.get, { token: next.patientToken }))!.step!.script).toBe(
    topic.scripts.reteach.en,
  );
  const fresh = await t.mutation(api.boards.startDemo, { lang: "en", plan: "ankle" });
  expect((await t.query(api.patient.get, { token: fresh.patientToken }))!.step!.script).toBe(
    topic.scripts.main.en,
  );
});

test("nobody at home can be skipped ahead before they choose what the nurse sees", async () => {
  const { boardToken } = await ready();
  expect(await t.mutation(api.home.twoDaysLater, { boardToken })).toBe(0);
});
