import { convexTest, type TestConvex } from "convex-test";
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
  await t.mutation(api.boards.markCalled, { boardToken, patientToken });
  expect((await t.query(api.boards.get, { boardToken }))!.patients[0].calledAt).toBeTypeOf("number");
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
    t.mutation(api.boards.markCalled, { boardToken: b.boardToken, patientToken: a.patientToken }),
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
