import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { lastWord, promise } from "../convex/voice/promise";
import { promises, promisesAgain, tallyPromises } from "../eval/promise";
import { loudness } from "../src/ear";
import { UI } from "../src/i18n";
import { cell, sheetOf } from "../src/Shift";
import { modules } from "./modules";

test("the shift's spreadsheet has a row for every answer, and never a formula", async () => {
  const t = convexTest(schema, modules);
  const { boardToken, patientToken } = await t.mutation(api.boards.startDemo, { lang: "es", plan: "burn" });
  await t.mutation(api.voice.talk.reply, {
    token: patientToken,
    topicIndex: 0,
    attempt: 1,
    text: "=1+1, la reviento con una aguja",
    spoken: false,
  });
  const shift = (await t.query(api.boards.shift, { boardToken }))!;
  const rows = sheetOf(shift, "es", UI.es).trim().split("\r\n");
  expect(rows).toHaveLength(4);
  expect(rows[1]).toContain(`"'=1+1, la reviento con una aguja"`);
  expect(cell('a "b"')).toBe('"a ""b"""');
  expect(await t.query(api.boards.shift, { boardToken: "nope" })).toBeNull();
});

test("no empty promise passes, and no real one is blamed", () => {
  for (const rows of [promises(), promisesAgain()])
    expect(tallyPromises(rows)).toMatchObject({ accepted: 0, blamed: 0 });
});

test("a correction replaces what came before, and a doubt can be taken out", () => {
  expect(lastWord("I wait, no, sorry, I call them now")).toBe("i call them now");
  expect(lastWord("no, I call them now")).toBe("no, I call them now");
  expect(promise("call", 1, "maybe I call today")).toEqual({ doubt: "for sure", firm: "i call today" });
  expect(promise("call", 1, "I finish work and then call today").doubt).toBe("now");
  expect(promise("call", 1, "I call today, even if it's late").doubt).toBeNull();
});

test("listening sessions start five a minute, and the rest wait their turn", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  try {
    const t = convexTest(schema, modules);
    const waits = [];
    for (let i = 0; i < 5; i++) waits.push(await t.mutation(internal.voice.speech.queue, {}));
    expect(waits).toEqual([0, 0, 0, 0, 0]);
    // More than forty seconds is too long to ask of anyone: the browser's own ear takes over.
    expect(await t.mutation(internal.voice.speech.queue, {})).toBeNull();
    vi.setSystemTime(1_030_000);
    expect(await t.mutation(internal.voice.speech.queue, {})).toBe(31_000);
    vi.setSystemTime(1_200_000);
    expect(await t.mutation(internal.voice.speech.queue, {})).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

test("the meter follows the voice", () => {
  expect(loudness(new Int16Array(100).buffer)).toBe(0);
  expect(loudness(new Int16Array(100).fill(9000).buffer)).toBe(1);
});
