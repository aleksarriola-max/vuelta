import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { TOPICS } from "../convex/content";
import schema from "../convex/schema";
import { echoes } from "../convex/voice/echo";
import { FOLLOW_UPS } from "../convex/voice/lines";
import { understand } from "../convex/voice/understand";
import { SECOND } from "../eval/second";
import { HELD_OUT, SPOKEN } from "../eval/spoken";
import { ANSWERS } from "../eval/versus";
import { modules } from "./modules";

const CLIPS = TOPICS.flatMap((t) =>
  Object.values(t.scripts).flatMap((s) => [
    { topicId: t.id, said: s.en },
    { topicId: t.id, said: s.es },
  ]),
);

test("reciting a clip is noticed, and people's own words never are", () => {
  // Without this check, most recitals would pass as understanding.
  const passed = CLIPS.flatMap((c) => [1, 2].map((n) => understand(c.topicId, n, c.said).outcome));
  expect(passed.filter((o) => o === "understood").length).toBeGreaterThan(18);
  for (const c of CLIPS) {
    expect([c.said, echoes(c.said)]).toEqual([c.said, true]);
    expect(echoes(`um, ${c.said.toUpperCase().replace(/[.,]/g, "")} okay`)).toBe(true);
  }
  for (const a of [...ANSWERS, ...SECOND, ...SPOKEN, ...HELD_OUT])
    expect([a.said, echoes(a.said)]).toEqual([a.said, false]);
  for (const t of TOPICS)
    for (const q of t.questions)
      for (const o of q.options)
        for (const said of Object.values(o.text)) expect([said, echoes(said)]).toEqual([said, false]);
});

test("a recital costs nothing: one more question, then the written options", async () => {
  const t = convexTest(schema, modules);
  const { patientToken: token, boardToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
  const say = (text: string) =>
    t.mutation(api.voice.talk.reply, { token, topicIndex: 0, attempt: 1, text, spoken: false });
  const clip = TOPICS[0].scripts.main.en;
  expect(await say(clip)).toMatchObject({
    outcome: "echo",
    say: FOLLOW_UPS.gently.en,
    settled: null,
    choices: false,
  });
  expect(await say(clip)).toMatchObject({ outcome: "echo", settled: null, choices: true });
  expect((await t.query(api.boards.get, { boardToken }))!.patients[0].statuses[0]).toBe("pending");
  expect(await say("no shower for me tonight")).toMatchObject({
    outcome: "understood",
    settled: { correct: true },
  });
});
test("the right answers we wrote ourselves are understood, and the wrong ones never are", () => {
  for (const t of TOPICS)
    t.questions.forEach((q, i) =>
      q.options.forEach((o) => {
        for (const said of Object.values(o.text))
          expect([said, understand(t.id, i + 1, said).outcome === "understood"]).toEqual([said, o.correct]);
      }),
    );
});

test("the nurse sees the words arrive, and they are gone once confirmed", async () => {
  const t = convexTest(schema, modules);
  const { patientToken: token, boardToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
  const board = () => t.query(api.voice.live.onBoard, { boardToken });
  await t.mutation(api.voice.live.speaking, { token, text: "I'll shower", checking: false });
  await t.mutation(api.voice.live.speaking, { token, text: "I'll shower like always", checking: true });
  expect(await board()).toEqual([{ patient: token, text: "I'll shower like always", checking: true }]);
  // Not judged while it's only being said.
  expect((await t.query(api.boards.get, { boardToken }))!.patients[0].statuses[0]).toBe("pending");
  await t.mutation(api.voice.talk.reply, {
    token,
    topicIndex: 0,
    attempt: 1,
    text: "I'll shower like always",
    spoken: true,
  });
  expect(await board()).toEqual([]);
  await t.mutation(api.voice.live.speaking, { token: "nobody", text: "hi", checking: false });
  expect(await board()).toEqual([]);
});
