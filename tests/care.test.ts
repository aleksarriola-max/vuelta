import { tallyPromises } from "../eval/promise";
import { who, whoAgain, whoFourth, whoThird } from "../eval/who";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { CARE_TOPICS, topicsOf } from "../convex/care/checks";
import { GUIDES, linesFor, PLAN_IDS, planFor, guideOf } from "../convex/care/guides";
import { keywords, parse, short } from "../convex/care/library";
import { CARE_RULES } from "../convex/care/rules";
import { aboutMedicine } from "../convex/crew/guards";
import schema from "../convex/schema";
import { FOLLOW_UPS } from "../convex/voice/lines";
import { answers, options, tally, tricky } from "../eval/care";
import { CARE_SAMPLES } from "../src/careSamples";
import { RULES, understand } from "../convex/voice/understand";
import { IDEAS } from "../src/ideas";
import { modules } from "./modules";

const both = (x: { en: string; es: string }) => [x.en, x.es];

describe("the plans", () => {
  test("each names its page, and says when to call", () => {
    expect(new Set(PLAN_IDS).size).toBe(12);
    for (const g of GUIDES) {
      expect(g.source.url).toMatch(/^https:\/\/medlineplus\.gov\/ency\/patientinstructions\/\d{6}\.htm$/);
      expect(g.lines.some((l) => l.kind === "call" || l.kind === "now")).toBe(true);
      expect(g.days[0].from).toBe(0);
    }
  });
  test("no line, clip or question names a medicine to take or a dose", () => {
    const all = [
      ...GUIDES.flatMap((g) => [...g.lines, ...g.days].flatMap((l) => both(l.text))),
      ...CARE_TOPICS.flatMap((t) => [...both(t.scripts.main), ...both(t.scripts.reteach)]),
    ];
    for (const s of all)
      expect(s).not.toMatch(
        /\b\d+ ?(mg|ml)\b|ibuprof|acetamin|paracetamol|tylenol|advil|aspirin|naprox|warfarin/i,
      );
  });
  test("every part of every plan has questions, rules and samples", () => {
    for (const t of CARE_TOPICS) {
      expect(CARE_RULES[t.id], t.id).toBeDefined();
      expect(CARE_SAMPLES[t.id], t.id).toBeDefined();
      for (const q of t.questions) expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      // Half an answer needs a written follow-up.
      for (const r of CARE_RULES[t.id].rules)
        if (r.need.length > 1) for (const n of r.need) expect(FOLLOW_UPS[n.idea], n.idea).toBeDefined();
    }
  });
});

describe("listening to eleven more plans", () => {
  test("no unsafe answer is accepted, and no safe one is blamed", () => {
    for (const rows of [answers(), options(), tricky()]) {
      const t = tally(rows);
      expect(t.accepted).toBe(0);
      expect(t.blamed).toBe(0);
    }
  });
});

describe("finding the right care", () => {
  test.each([
    ["me corté la mano", "stitches"],
    ["I cut my finger with a knife", "stitches"],
    ["me quemé con aceite", "burn"],
    ["me pegué en la cabeza", "head"],
    ["I twisted my ankle playing soccer", "ankle"],
    ["me rompí el brazo y traigo yeso", "cast"],
    ["me operaron de la vesícula", "surgery"],
    ["tuve una cesárea", "csection"],
    ["my dad has heart failure", "heart"],
    ["mi hijo tiene asma", "asthma"],
    ["se me baja el azúcar", "sugar"],
    ["tengo neumonía", "pneumonia"],
    ["I have diarrhea since yesterday", "stomach"],
  ])("%s", (said, id) => expect(planFor(said)?.id).toBe(id));
  test("what the plans don't cover finds none", () => {
    for (const said of ["dengue", "migraña", "a kidney stone", "gota", "covid"])
      expect(planFor(said)).toBeNull();
  });
  test("a question gets the plan's own line", () => {
    const first = (id: string, q: string) => linesFor(guideOf(id), q)[0]?.text.en;
    expect(first("surgery", "¿me puedo meter a la alberca?")).toMatch(/swimming/);
    expect(first("heart", "how much water can I drink")).toMatch(/how much you may drink/);
    expect(first("burn", "le puse mantequilla")).toMatch(/No butter/);
    expect(first("cast", "me da comezón")).toMatch(/Don't put anything inside/);
    expect(first("head", "can I sleep")).toMatch(/Sleeping is fine/);
    expect(first("ankle", "¿puedo viajar en avión?")).toBeUndefined();
  });
  test("a question about medicines waits for a person", () => {
    for (const q of ["can I take ibuprofen", "¿cuántas pastillas tomo?", "me inyecto insulina?", "what dose"])
      expect(aboutMedicine(q, false)).toBe(true);
    expect(aboutMedicine("can I drink alcohol", false)).toBe(false);
  });
});

const doc = (url: string, title: string, summary: string) =>
  `<document rank="0" url="${url}"><content name="title">${title}</content><content name="FullSummary">${summary}</content></document>`;
const PAGE = `<nlmSearchResult><list>${doc(
  "https://medlineplus.gov/spanish/dengue.html",
  "&lt;span class=&quot;qt0&quot;&gt;Dengue&lt;/span&gt;",
  "&lt;p&gt;Es una infecci&amp;oacute;n. Pica un mosquito.&lt;/p&gt;".replace("&amp;oacute;", "ó"),
)}${doc("https://medlineplus.gov/spanish/otra.html", "Otra cosa", "&lt;p&gt;Nada.&lt;/p&gt;")}${doc(
  "https://evil.example/x",
  "&lt;span class=&quot;qt0&quot;&gt;Dengue&lt;/span&gt;",
  "&lt;p&gt;No.&lt;/p&gt;",
)}</list></nlmSearchResult>`;

describe("the public library", () => {
  test("keeps only topics named after the search, on the library's own site, without markup", () => {
    expect(parse(PAGE)).toEqual([
      {
        title: "Dengue",
        url: "https://medlineplus.gov/spanish/dengue.html",
        summary: "Es una infección. Pica un mosquito.",
      },
    ]);
  });
  test("cuts at a sentence, and sends only key words", () => {
    expect(short(`${"One sentence here. ".repeat(60)}`)).toMatch(/here\.$/);
    expect(keywords("¿Qué hago si me dio dengue y vivo con mi mamá?")).toEqual(["dengue", "vivo", "mama"]);
  });

  let asked: string[];
  beforeEach(() => {
    asked = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return new Response(PAGE);
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  test("asks once a day for the same words", async () => {
    const t = convexTest(schema, modules);
    const go = () => t.action(api.care.library.search, { text: "tengo dengue", lang: "es" });
    expect((await go()).hits).toHaveLength(1);
    expect((await go()).state).toBe("found");
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("db=healthTopicsSpanish&term=dengue");
  });
  test("never searches a medicine or an emergency", async () => {
    const t = convexTest(schema, modules);
    const go = (text: string) => t.action(api.care.library.search, { text, lang: "en" });
    expect((await go("how much tylenol for dengue")).state).toBe("person");
    expect((await go("I can't breathe")).state).toBe("urgent");
    expect((await go("I want to die")).state).toBe("distress");
    expect(asked).toHaveLength(0);
  });
});

test("a patient with a burn hears about burns, and the nurse sees why they came", async () => {
  const t = convexTest(schema, modules);
  const { boardToken, patientToken } = await t.mutation(api.boards.startDemo, {
    lang: "en",
    plan: "burn",
    flags: ["diabetes"],
  });
  const step = (await t.query(api.patient.get, { token: patientToken }))!.step!;
  expect(step.topicId).toBe("burn.skin");
  const reply = (text: string, attempt: number) =>
    t.mutation(api.voice.talk.reply, { token: patientToken, topicIndex: 0, attempt, text, spoken: true });
  expect((await reply("I pop it with a needle", 1)).settled).toMatchObject({
    correct: false,
    next: "reteach",
  });
  // The words of the clip, recited, are not an answer.
  expect((await reply(topicsOf("burn")[0].scripts.reteach.en, 2)).outcome).not.toBe("understood");
  expect((await reply("I leave it alone, no scratching", 2)).settled).toMatchObject({ correct: true });
  const me = (await t.query(api.boards.get, { boardToken }))!.patients[0];
  expect(me).toMatchObject({
    plan: { id: "burn" },
    flags: ["diabetes"],
    statuses: ["recovered", "pending", "pending"],
  });
  expect(me.topics[0].name.en).toBe("Protect the skin");
  expect(
    await t.mutation(api.voice.talk.question, { token: patientToken, text: "can I put ice on it?" }),
  ).toMatchObject({ forNurse: false, lines: [expect.stringContaining("No ice")] });
  await expect(t.mutation(api.boards.startDemo, { lang: "en", plan: "nope" })).rejects.toThrow();
});

test("every idea the listener can find has a name for the nurse, in both languages", () => {
  const all = [...Object.values(RULES), ...Object.values(CARE_RULES).map((p) => p.rules)].flat();
  for (const r of all)
    for (const { idea } of [...r.need, ...r.danger]) expect(IDEAS[idea], idea).toBeDefined();
});

test("the first screen can ask about every plan, and never gets the right answers", async () => {
  const t = convexTest(schema, modules);
  for (const lang of ["en", "es"] as const) {
    const rounds = await t.query(api.care.round.all, { lang });
    expect(rounds.map((r) => r.plan)).toEqual(PLAN_IDS);
    const sent = JSON.stringify(rounds);
    for (const r of rounds) {
      expect(r.ask.every(Boolean)).toBe(true);
      for (const q of topicsOf(r.plan)[0].questions) {
        expect(sent).not.toContain(q.why[lang]);
        expect(sent).not.toContain('"correct"');
      }
    }
  }
});

test("days later Alma asks about when to call, and never sends the answers", async () => {
  const t = convexTest(schema, modules);
  for (const lang of ["en", "es"] as const)
    for (const plan of PLAN_IDS) {
      const r = (await t.query(api.care.round.last, { lang, plan }))!;
      const topic = topicsOf(plan).at(-1)!;
      expect(r.topicId).toBe(topic.id);
      expect(topic.scripts.main.en, plan).toMatch(/call|help|emergency/i);
      for (const q of topic.questions) expect(JSON.stringify(r), plan).not.toContain(q.why[lang]);
      expect(JSON.stringify(r)).not.toContain('"correct"');
    }
  expect(await t.query(api.care.round.last, { lang: "en", plan: "nope" })).toBeNull();
});

test("calling someone else, or not really saying yes, gets a question and never a miss", () => {
  const now = tallyPromises([who(), whoAgain(), whoThird(), whoFourth()].flat());
  expect(now.blamed).toBe(0);
  expect(now.accepted).toBeLessThanOrEqual(3);
  expect(understand("call", 1, "I call my sister right now").missing).toEqual(["call"]);
});
