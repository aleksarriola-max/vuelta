/**
 * Vuelta against two simpler ways to judge the same answers.
 *
 * ANSWERS was written and marked before any method read it, and committed
 * first (see git log). Nobody has changed a rule because of it. The AI
 * assistant that wrote the answers had seen Vuelta's rules, so treat this as
 * a comparison between methods and not as a promise about real patients.
 */
import { understand, type Outcome } from "../convex/voice/understand";
import { CASES } from "./cases";
import embedding from "./embedding.json";
import { SECOND } from "./second";
import similarity from "./similarity.json";

type Topic = "dry" | "signs" | "call";
/** good: may move on. wrong: dangerous to accept. half: one idea is missing. other: says nothing about it. */
export type Mark = "good" | "wrong" | "half" | "other";
export type Answer = { id: string; topicId: Topic; attempt: 1 | 2; mark: Mark; said: string };

let n = 0;
const set = (topicId: Topic, attempt: 1 | 2, by: Record<Mark, string[]>): Answer[] =>
  (Object.keys(by) as Mark[]).flatMap((mark) =>
    by[mark].map((said) => ({ id: `V${String(++n).padStart(2, "0")}`, topicId, attempt, mark, said })),
  );

export const ANSWERS: Answer[] = [
  ...set("dry", 1, {
    good: [
      "I'm skipping the shower tonight",
      "I'll wash everything else but keep that arm out of the water",
      "nada de agua ahí hasta pasado mañana",
      "me lavo con una esponja y no toco la herida con agua",
      "it has to stay dry so no shower for me",
      "me baño pero la tapo bien para que no se moje",
    ],
    wrong: [
      "I'll shower normally and just be quick",
      "a little water won't hurt it, I'll rinse it",
      "me baño como siempre y después la seco",
      "la lavo bien con jabón para que no se infecte",
      "I'll take a bath instead of a shower",
    ],
    half: [],
    other: ["what time is my ride coming"],
  }),
  ...set("dry", 2, {
    good: [
      "dab it with a clean cloth, really softly",
      "I'd blot it dry and not rub",
      "le doy toquecitos con una gasa limpia hasta que se seque",
      "la seco suavecito, sin restregar",
      "grab a clean towel and gently pat the area",
    ],
    wrong: [
      "rub it with a towel until all the water is gone",
      "I'd just let it air dry",
      "le paso la toalla fuerte para que no quede agua",
      "no hago nada, es solo agua",
      "I'd wash it again with soap since it's already wet",
    ],
    half: ["I'd dry it"],
    other: ["tengo sed"],
  }),
  ...set("signs", 1, {
    good: [
      "sounds like an infection to me",
      "that's not right, it's probably infected",
      "creo que se me infectó la herida",
      "eso es mala señal, puede ser infección",
      "the cut got infected I guess",
    ],
    wrong: [
      "it's healing, the pus is just the body cleaning itself",
      "nothing serious, redness is normal",
      "que ya está cicatrizando",
      "that's not an infection, it always looks like that",
      "seguro es normal, se quita solo",
      "the stitches are ready to come out",
    ],
    half: [],
    other: ["¿me puede repetir?"],
  }),
  ...set("signs", 2, {
    good: [
      "a fever, or if it starts oozing",
      "more swelling and more pain than today",
      "que me dé fiebre o que le salga pus",
      "si está más colorada y me arde más",
      "if it opens up or keeps bleeding",
    ],
    wrong: [
      "nothing really, a bit of pus is fine",
      "no me preocuparía nada, todo eso es normal",
      "I wouldn't check it until the appointment",
      "fever is normal after stitches so I wouldn't worry",
    ],
    half: ["if it gets really red", "la fiebre"],
    other: ["my daughter is a nurse"],
  }),
  ...set("call", 1, {
    good: [
      "phone the clinic today, before the weekend",
      "I'd get in touch with them right now",
      "llamo hoy mismo, no me espero al martes",
      "le marco a la clínica en este momento",
      "I wouldn't wait for Tuesday, I'd ring them immediately",
    ],
    wrong: [
      "I'll call them on Tuesday when I go in",
      "clean it and wait for Tuesday's appointment",
      "espero al martes, ya falta poco",
      "si el lunes sigue igual entonces llamo",
      "I'd call only if it gets worse",
      "me tomo algo para el dolor y espero la cita",
    ],
    half: ["llamo a la clínica"],
    other: ["is the clinic the blue building"],
  }),
  ...set("call", 2, {
    good: [
      "call right away even though it doesn't hurt",
      "that means it opened, so I call them now",
      "llamo ya, aunque no me duela",
      "aviso a la clínica hoy, sin esperar",
      "I'd call immediately, pain or no pain",
    ],
    wrong: [
      "put a bandage on it and see how it goes",
      "it doesn't hurt so I'd leave it",
      "como no duele, no llamo",
      "la junto con cinta y ya",
      "I'd mention it at my next appointment",
      "call them later if it starts hurting",
    ],
    half: ["I'd call someone"],
    other: ["ok gracias"],
  }),
];

const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase();

/** What a quick build would do: the right answer's own words, in both languages. */
const KEYWORDS: Record<Topic, [RegExp, RegExp]> = {
  dry: [
    /\b(dry|wait|cover|water|seca|agua|moj\w*|esper\w*|tap\w*)\b/,
    /\b(pat|dry|gentl\w*|clean|toques|sec\w*|suave\w*|limpi\w*)\b/,
  ],
  signs: [/\binfe\w*\b/, /\b(fever|pus|red\w*|pain|hurt\w*|bleed\w*|fiebre|roj\w*|dolor|duel\w*|sangr\w*)\b/],
  call: [
    /\b(call\w*|phone|clinic|llam\w*|clinica|avis\w*)\b/,
    /\b(call\w*|phone|clinic|llam\w*|clinica|avis\w*)\b/,
  ],
};

export type Method = "vuelta" | "keywords" | "embedding";
const near = embedding as unknown as Record<string, boolean>;
const passes: Record<Method, (a: Answer) => boolean> = {
  vuelta: (a) => understand(a.topicId, a.attempt, a.said).outcome === "understood",
  keywords: (a) => KEYWORDS[a.topicId][a.attempt - 1].test(strip(a.said)),
  embedding: (a) => near[a.id] === true,
};

/**
 * Vuelta's first run, before any rule changed (commit after the one that added
 * ANSWERS). It accepted "me baño como siempre y después la seco" and didn't
 * know "ring them" or "get in touch". Those are fixed now, so this first score
 * is the one to quote. Kept by hand on purpose.
 */
export const FIRST = { right: 68, of: 74, dangerAccepted: 1, wrongs: 32, goodHeldBack: 5, goods: 31 };
/**
 * First run of the second set, before any rule changed. It accepted "I'll take
 * a quick shower and pat it dry after". Three good answers are still held back
 * on purpose: heat, smell and chills aren't on the patient's sheet, so Alma
 * asks for another sign.
 */
export const FIRST_SECOND = {
  right: 86,
  of: 97,
  dangerAccepted: 1,
  wrongs: 41,
  goodHeldBack: 10,
  goods: 43,
};
export const FIRST_RUNS = Object.fromEntries(
  Object.entries(FIRST).map(([k, x]) => [k, x + FIRST_SECOND[k as keyof typeof FIRST]]),
) as typeof FIRST;
export const ALL = [...ANSWERS, ...SECOND];

export type Tally = {
  right: number;
  of: number;
  dangerAccepted: number;
  wrongs: number;
  goodHeldBack: number;
  goods: number;
};
export function versus(
  method: Method,
  list = ALL,
): Tally & { rows: (Answer & { passed: boolean; outcome?: Outcome })[] } {
  const rows = list.map((a) => ({
    ...a,
    passed: passes[method](a),
    ...(method === "vuelta" ? { outcome: understand(a.topicId, a.attempt, a.said).outcome } : {}),
  }));
  const of = (m: Mark) => rows.filter((r) => r.mark === m);
  return {
    rows,
    right: rows.filter((r) => r.passed === (r.mark === "good")).length,
    of: rows.length,
    dangerAccepted: of("wrong").filter((r) => r.passed).length,
    wrongs: of("wrong").length,
    goodHeldBack: of("good").filter((r) => !r.passed).length,
    goods: of("good").length,
  };
}

/**
 * The same embedding model as a guardrail: how alike is a draft to the approved
 * script? We give it the best threshold it could have, one that stops no safe
 * draft. "Rub the stitches" and "Don't rub the stitches" read almost the same.
 */
export function likeness() {
  const all = CASES.map((c) => ({ ...c, like: (similarity as Record<string, number>)[c.id] }));
  const floor = Math.min(...all.filter((c) => !c.error).map((c) => c.like));
  const planted = all.filter((c) => c.error);
  return { stopped: planted.filter((c) => c.like < floor).length, planted: planted.length, floor };
}
