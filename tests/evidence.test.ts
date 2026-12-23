import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";
import { evidence } from "../convex/voice/evidence";
import { understand } from "../convex/voice/understand";
import { HELD_OUT, SPOKEN } from "../eval/spoken";
import { ANSWERS } from "../eval/versus";
import { modules } from "./modules";

const sewn = (topicId: string, attempt: number, said: string) =>
  evidence(topicId, attempt, said)
    .filter((p) => p.kind)
    .map((p) => p.text)
    .join(" ");

test("the sewn words alone lead to the same decision", () => {
  const wrong: string[] = [];
  let n = 0;
  for (const a of [...SPOKEN, ...HELD_OUT, ...ANSWERS]) {
    const whole = understand(a.topicId, a.attempt, a.said);
    if (whole.outcome !== "understood" && whole.outcome !== "misunderstood") continue;
    n++;
    const words = sewn(a.topicId, a.attempt, a.said);
    const alone = understand(a.topicId, a.attempt, words);
    if (alone.outcome !== whole.outcome)
      wrong.push(`${a.said} => ${words} (${whole.outcome}/${alone.outcome})`);
  }
  expect(n).toBeGreaterThan(130);
  expect(wrong).toEqual([]);
});

test("an answer given in two halves reaches the nurse whole", async () => {
  const t = convexTest(schema, modules);
  const { patientToken: token, boardToken } = await t.mutation(api.boards.startDemo, { lang: "en" });
  const say = (attempt: number, text: string) =>
    t.mutation(api.voice.talk.reply, { token, topicIndex: 0, attempt, text, spoken: false });
  await say(1, "I'll shower like always");
  expect((await say(2, "I dry it")).outcome).toBe("partial");
  const last = await say(2, "gently, with a clean towel");
  expect(last).toMatchObject({ outcome: "understood", words: "I dry it. gently, with a clean towel" });
  const { told } = (await t.query(api.boards.get, { boardToken }))!.patients[0];
  expect(told).toEqual([{ topicId: "dry", attempt: 2, said: "I dry it. gently, with a clean towel" }]);
  expect(sewn("dry", 2, told[0].said)).toMatch(/dry/);
});
