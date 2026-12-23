import { convexTest } from "./convex";
import { type TestConvex } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { TOPICS } from "../convex/content";
import schema from "../convex/schema";
import { modules } from "./modules";

let t: TestConvex<typeof schema>;
beforeEach(() => {
  vi.stubEnv("ADMIN_KEY", "a-long-enough-admin-key");
  t = convexTest(schema, modules);
});

const read = async (token: string) => (await t.query(api.patient.get, { token }))!;
async function reply(token: string, right: boolean) {
  const { step } = await read(token);
  const choice = TOPICS[step!.topicIndex].questions[step!.attempt - 1].options.findIndex(
    (o) => o.correct === right,
  );
  return await t.mutation(api.patient.answer, {
    token,
    topicIndex: step!.topicIndex,
    attempt: step!.attempt,
    choice,
  });
}
const demo = () => t.mutation(api.boards.startDemo, { lang: "en" });
const statuses = async (boardToken: string) =>
  (await t.query(api.boards.get, { boardToken }))!.patients[0].statuses;

test("a miss brings a different explanation and a new question, and the nurse sees it", async () => {
  const { boardToken, patientToken } = await demo();
  const before = (await read(patientToken)).step!;
  await reply(patientToken, false);
  expect(await statuses(boardToken)).toEqual(["reteaching", "pending", "pending"]);
  const after = (await read(patientToken)).step!;
  expect(after.topicId).toBe(before.topicId);
  expect(after.script).not.toBe(before.script);
  expect(after.prompt).not.toBe(before.prompt);
  await reply(patientToken, true);
  expect(await statuses(boardToken)).toEqual(["recovered", "pending", "pending"]);
});

test("two misses ask for a person, not a third video", async () => {
  const { boardToken, patientToken } = await demo();
  await reply(patientToken, false);
  await reply(patientToken, false);
  expect(await statuses(boardToken)).toEqual(["call", "pending", "pending"]);
  expect((await read(patientToken)).step!.topicIndex).toBe(1);
  const { missed } = (await t.query(api.boards.get, { boardToken }))!.patients[0];
  expect(missed.map((m) => [m.topicId, m.attempt])).toEqual([
    ["dry", 1],
    ["dry", 2],
  ]);
  expect(missed[0].point.en).toContain("24 to 48 hours");
  await t.mutation(api.boards.settle, { boardToken, patientToken, as: "clear" });
  const me = (await t.query(api.boards.get, { boardToken }))!.patients[0];
  expect(me.calledAt).toBeTypeOf("number");
  expect(me.statuses).toEqual(["helped", "pending", "pending"]);
});

test("three right answers finish", async () => {
  const { patientToken } = await demo();
  for (let i = 0; i < 3; i++) await reply(patientToken, true);
  expect((await read(patientToken)).step).toBeNull();
});

test("the right answer is not sent before the patient replies", async () => {
  const { patientToken } = await demo();
  expect(JSON.stringify(await read(patientToken))).not.toMatch(/correct|why/);
});

test("a double tap does not answer the next question", async () => {
  const { patientToken } = await demo();
  const args = { token: patientToken, topicIndex: 0, attempt: 1, choice: 1 };
  await t.mutation(api.patient.answer, args);
  await expect(t.mutation(api.patient.answer, args)).rejects.toThrow();
});

test("visitors do not share anything", async () => {
  const [a, b] = [await demo(), await demo()];
  await reply(a.patientToken, false);
  expect(await statuses(b.boardToken)).toEqual(["pending", "pending", "pending"]);
  await expect(
    t.mutation(api.boards.settle, { boardToken: b.boardToken, patientToken: a.patientToken, as: "clear" }),
  ).rejects.toThrow();
});

test("public results count real test sessions only", async () => {
  const d = await demo();
  for (let i = 0; i < 3; i++) await reply(d.patientToken, true);
  expect((await t.query(api.results.publicTest, {})).people).toBe(0);

  const board = await t.mutation(api.boards.createTest, { adminKey: "a-long-enough-admin-key" });
  const { patientToken } = await t.mutation(api.boards.joinTest, { boardToken: board, lang: "es" });
  await reply(patientToken, false);
  for (let i = 0; i < 3; i++) await reply(patientToken, true);
  expect(await t.query(api.results.publicTest, {})).toEqual({ people: 1, topics: 3, first: 2, after: 3 });
  await expect(
    t.mutation(api.patient.simulateMiss, { token: patientToken, topicIndex: 0, attempt: 1 }),
  ).rejects.toThrow();
});

test("every question has exactly one right answer, in both languages", () => {
  for (const topic of TOPICS)
    for (const q of topic.questions) {
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      for (const l of ["en", "es"] as const) expect(new Set(q.options.map((o) => o.text[l])).size).toBe(3);
    }
});

test("the evening shift fills the board, runs by itself, and leaves the real patient alone", async () => {
  vi.useFakeTimers();
  try {
    const { boardToken, patientToken } = await demo();
    await t.mutation(api.boards.busyEvening, { boardToken, lang: "en" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const board = (await t.query(api.boards.get, { boardToken }))!;
    expect(board.patients).toHaveLength(8);
    expect(board.patients.filter((p) => p.auto).every((p) => p.phase === "done")).toBe(true);
    expect(board.patients.filter((p) => p.statuses.includes("call"))).toHaveLength(2);
    expect(board.patients.find((p) => p.token === patientToken)!.statuses).toEqual([
      "pending",
      "pending",
      "pending",
    ]);
    expect((await t.query(api.results.publicTest, {})).people).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

test("the board's feed says what happened, newest first", async () => {
  const { boardToken, patientToken } = await demo();
  await reply(patientToken, false);
  await reply(patientToken, true);
  const { feed } = (await t.query(api.boards.get, { boardToken }))!;
  expect(feed.map((f) => f.result)).toEqual(["recovered", "reteaching"]);
});

test("after a call the nurse can send one part back, and only that part is asked again", async () => {
  const { boardToken, patientToken } = await demo();
  await reply(patientToken, true);
  await reply(patientToken, false);
  await reply(patientToken, false);
  await reply(patientToken, true);
  expect((await read(patientToken)).step).toBeNull();
  await t.mutation(api.boards.settle, { boardToken, patientToken, as: "again" });
  expect(await statuses(boardToken)).toEqual(["understood", "pending", "understood"]);
  expect((await read(patientToken)).step).toMatchObject({ topicIndex: 1, attempt: 1, phase: "watch" });
  await reply(patientToken, true);
  expect(await statuses(boardToken)).toEqual(["understood", "understood", "understood"]);
  expect((await read(patientToken)).step).toBeNull();
});

test("pretend patients speak, and the board shows their words before judging them", async () => {
  vi.useFakeTimers();
  try {
    const { boardToken } = await demo();
    await t.mutation(api.boards.busyEvening, { boardToken, lang: "en" });
    const heard = new Set<string>();
    for (let i = 0; i < 400; i++) {
      vi.advanceTimersByTime(200);
      await t.finishInProgressScheduledFunctions();
      for (const s of await t.query(api.voice.live.onBoard, { boardToken })) heard.add(s.text);
    }
    expect([...heard].some((x) => x.split(" ").length === 2)).toBe(true);
    expect(heard.size).toBeGreaterThan(20);
    const shift = (await t.query(api.boards.shift, { boardToken }))!;
    const said = shift.patients.flatMap((p) => p.topics.flatMap((x) => x.answers.map((a) => a.said)));
    expect(said.filter(Boolean).length).toBeGreaterThan(15);
  } finally {
    vi.useRealTimers();
  }
});

test("erasing a board leaves nothing behind", async () => {
  const { boardToken, patientToken } = await demo();
  const other = await demo();
  await t.mutation(api.voice.talk.reply, {
    token: patientToken,
    topicIndex: 0,
    attempt: 1,
    text: "I wash it with soap",
    spoken: true,
  });
  await t.mutation(api.boards.erase, { boardToken });
  expect(await t.query(api.boards.get, { boardToken })).toBeNull();
  expect(await t.query(api.patient.get, { token: patientToken })).toBeNull();
  await t.run(async (ctx) => {
    expect(await ctx.db.query("turns").collect()).toHaveLength(0);
    expect(await ctx.db.query("answers").collect()).toHaveLength(0);
  });
  expect(await t.query(api.boards.get, { boardToken: other.boardToken })).not.toBeNull();
});

test("erasing a board with hundreds of rows still leaves nothing behind", async () => {
  const { boardToken, patientToken } = await demo();
  vi.useFakeTimers();
  try {
    await t.run(async (ctx) => {
      const s = (await ctx.db
        .query("sessions")
        .withIndex("by_token", (q) => q.eq("token", patientToken))
        .unique())!;
      for (let i = 0; i < 700; i++)
        await ctx.db.insert("nurseNotes", { sessionId: s._id, text: "a question" });
    });
    await t.mutation(api.boards.erase, { boardToken });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await t.run(async (ctx) => (await ctx.db.query("nurseNotes").collect()).length)).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
