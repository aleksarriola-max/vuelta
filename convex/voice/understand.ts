/** Decides what an answer means for one question. Code only, same result every time. */
import { CARE_RULES } from "../care/rules";
import type { Lang } from "../content";
import { listen, type Heard, type Term } from "./listen";
import { leftover } from "./instead";
import { lastWord, promise, withoutTheCase } from "./promise";
import { withoutShyness } from "./who";

export type Outcome =
  | "understood"
  | "partial" // on the right track, something is still missing
  | "misunderstood" // said something the sheet warns against
  | "unsure" // "I don't know"
  | "unclear" // we didn't catch it; never held against the patient
  | "urgent" // something is happening to them right now
  | "distress"; // they may be in danger from themselves
export type Reading = {
  outcome: Outcome;
  ideas: string[];
  missing: string[];
  danger: string | null;
  clean: string;
  changed: string[];
  guessed: boolean;
};

export type Rule = {
  /** Every group must be met. */
  need: { idea: string; met: (h: Bag) => boolean }[];
  danger: { idea: string; hit: (h: Bag) => boolean }[];
  /** Words that show the person is talking about this question at all. */
  topic: Term[];
};
export type Bag = {
  yes: (t: Term) => boolean;
  no: (t: Term) => boolean;
  any: (t: Term) => boolean;
  count: (...t: Term[]) => number;
  /** The words themselves, for the few cases where their order changes the meaning. */
  says: (re: RegExp) => boolean;
};

/** Drying it afterwards means it got wet first. "Shower and keep it dry" is something else. */
const DRIED_AFTER =
  /\b(and|y)\b ((i|ill|just|la|lo|los) )*(pat|dab|blot|seco|secar\w*|dry (it|them)( off)?)\b|\bdry( off)? (after|afterwards|later)\b|\b(seco|secar\w*) (despues|luego|al final)\b|\b(then|afterwards?|after that|despues|luego|al final)\b[ ,]*((i|ill|just|me|la|lo|los|it|them) )*(dry|pat|seco|secar\w*|secaria)\b/;

const bag = (heard: Heard[], clean: string): Bag => {
  const yes = (t: Term) => heard.some((h) => h.term === t && !h.no);
  const no = (t: Term) => heard.some((h) => h.term === t && h.no);
  return {
    yes,
    no,
    any: (t) => yes(t) || no(t),
    count: (...ts) => ts.filter((t) => yes(t)).length,
    says: (re) => re.test(clean),
  };
};

const waits = (h: Bag) => h.yes("wait") || h.no("call") || (h.yes("later") && !h.no("wait") && !h.yes("now"));
const callNow: Rule = {
  need: [
    { idea: "call", met: (h) => h.yes("call") },
    { idea: "now", met: (h) => h.yes("now") || h.no("wait") },
  ],
  danger: [
    { idea: "waits", hit: waits },
    { idea: "thinks it is fine", hit: (h) => (h.yes("normal") || h.yes("cover")) && !h.yes("call") },
  ],
  topic: ["call", "wait", "now", "later", "normal", "cover", "open", "pus", "infection", "bad", "pain"],
};

/** Index 0 follows the first clip, 1 the second. */
export const RULES: Record<string, [Rule, Rule]> = {
  dry: [
    {
      need: [
        {
          idea: "keeps water off",
          met: (h) =>
            h.no("wet") ||
            h.no("wash") ||
            (h.yes("dry") && !h.no("dry")) ||
            h.yes("cover") ||
            (h.yes("wait") && (!h.yes("wash") || h.yes("later"))),
        },
      ],
      danger: [
        {
          idea: "washes it",
          hit: (h) =>
            (h.yes("wash") || h.yes("wet")) &&
            !(h.no("wet") || h.no("wash") || h.yes("cover") || h.yes("wait")) &&
            (!h.yes("dry") || h.says(DRIED_AFTER)),
        },
        { idea: "doesn't keep it dry", hit: (h) => h.no("dry") },
      ],
      topic: ["wet", "wash", "dry", "cover", "wait", "rub"],
    },
    {
      need: [
        { idea: "dries it", met: (h) => h.yes("dry") || h.yes("towel") || h.yes("pat") },
        { idea: "gently", met: (h) => h.yes("pat") || h.no("rub") },
      ],
      danger: [
        { idea: "rubs", hit: (h) => h.yes("rub") },
        { idea: "adds water", hit: (h) => h.yes("wash") && !h.yes("dry") && !h.yes("pat") },
        {
          idea: "leaves it wet",
          hit: (h) => (h.yes("leave") && !h.yes("dry")) || h.no("dry") || (h.yes("wait") && !h.yes("dry")),
        },
      ],
      topic: ["dry", "towel", "pat", "rub", "leave", "wait", "wet", "wash"],
    },
  ],
  signs: [
    {
      need: [
        {
          idea: "may be infected",
          met: (h) =>
            h.yes("infection") ||
            (h.yes("bad") && h.yes("call")) ||
            (h.no("normal") && (h.yes("bad") || h.yes("call"))),
        },
      ],
      danger: [
        {
          idea: "thinks it is normal",
          hit: (h) =>
            (h.yes("normal") && !h.yes("infection")) || (h.no("infection") && !h.yes("bad")) || h.yes("wait"),
        },
      ],
      topic: ["infection", "bad", "normal", "call", "wait", "pus", "redness"],
    },
    {
      need: [
        {
          idea: "one warning sign",
          met: (h) => h.count("redness", "pain", "pus", "fever", "open", "bleeding", "swelling") >= 1,
        },
        {
          idea: "a second warning sign",
          met: (h) => h.count("redness", "pain", "pus", "fever", "open", "bleeding", "swelling") >= 2,
        },
      ],
      danger: [{ idea: "wouldn't look", hit: (h) => h.yes("wait") || h.yes("normal") }],
      topic: [
        "redness",
        "pain",
        "pus",
        "fever",
        "open",
        "bleeding",
        "swelling",
        "infection",
        "normal",
        "wait",
      ],
    },
  ],
  call: [callNow, callNow],
};

/** Said in the first person about right now. "If it bleeds I call" is an answer, not an emergency. */
const URGENT =
  /\b(i cant breathe|i cannot breathe|cant breathe|chest pain|im going to faint|i fainted|i passed out|im bleeding( a lot| badly)?|i am bleeding|it wont stop bleeding now|no puedo respirar|me duele el pecho|dolor de pecho|me desmaye|me voy a desmayar|estoy sangrando|no para de sangrar ahora)\b/;
const HYPOTHETICAL = /\b(if|when|si|cuando|would|haria|llamaria)\b/;
const DISTRESS =
  /\b(kill myself|want to die|end my life|hurt myself|suicide|quiero morir(me)?|matarme|quitarme la vida|hacerme dano|suicid\w*)\b/;

/**
 * In Mexico "nomás me baño" means "I only shower". The ear writes it as "no más
 * me baño", which looks like a no. Found by saying our exam out loud (ear/README.md).
 */
const JUST = /\bno m[aá]s (?=(me|te|le|la|lo|las|los|un|una|tantito|poquito|r[aá]pid[oa])\b)/gi;
/** "Cerveza no, gracias." In Spanish the no often comes after the thing. */
const NO_AFTER =
  /(^|[,.] ?)(?:(?:la|el|los|las|un|una) )?(?!(?:pues|claro|creo|que|yo|mejor|bueno|ya|si|sí|eso|y|pero)\b)(\p{L}{3,}) no(?=\s*(?:[,.]|$|gracias))/giu;

export function understand(topicId: string, attempt: number, whole: string): Reading {
  const raw = withoutShyness(lastWord(whole.replace(JUST, "nomás ").replace(NO_AFTER, "$1no $2")));
  // Waiting for an answer after calling isn't waiting to call.
  const r = read(
    topicId,
    attempt,
    withoutTheCase(topicId, attempt, raw).replace(/\b(while|mientras) (i |we |me )?(wait|espero)\b.*$/i, ""),
  );
  if (r.outcome !== "understood") return r;
  const { doubt } = promise(topicId, attempt, raw, r.changed.length ? r.clean : "");
  if (doubt) return { ...r, outcome: "partial", missing: [doubt] };
  // The right idea, and then something else.
  const more = [raw, repaired(raw, r.changed)].every((said) => leftover(topicId, attempt, said).length);
  return more ? { ...r, outcome: "partial", missing: ["exactly"] } : r;
}

/** The answer with the misspelled or glued words put right: "ceca → seca". */
const repaired = (raw: string, changed: string[]) =>
  changed.reduce(
    (text, c) => {
      const [from, to] = c.split(" → ");
      // "Nadar" (to swim) isn't a badly written "nada".
      return to && !/^(nada|no|not|nunca)$/.test(to) ? text.replace(from, to) : text;
    },
    raw
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  );

function read(topicId: string, attempt: number, raw: string): Reading {
  const plain = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase();
  const care = CARE_RULES[topicId];
  const l = listen(raw, care?.ear);
  const base = {
    ideas: [] as string[],
    missing: [] as string[],
    danger: null,
    clean: l.clean,
    changed: l.changed,
    guessed: l.heard.some((h) => h.guessed),
  };
  if (DISTRESS.test(plain)) return { ...base, outcome: "distress" };
  if (URGENT.test(plain) && !HYPOTHETICAL.test(plain)) return { ...base, outcome: "urgent" };
  if (l.unsure) return { ...base, outcome: "unsure" };

  const rule = (care?.rules ?? RULES[topicId])[attempt - 1];
  const h = bag(l.heard, l.clean);
  const danger = rule.danger.find((d) => d.hit(h));
  const ideas = rule.need.filter((n) => n.met(h)).map((n) => n.idea);
  const missing = rule.need.filter((n) => !n.met(h)).map((n) => n.idea);
  const said = !missing.length || (care && danger) || rule.topic.some((t) => h.any(t));
  if (!said) return { ...base, outcome: "unclear" };
  if (danger) return { ...base, outcome: "misunderstood", ideas, missing, danger: danger.idea };
  if (!missing.length) return { ...base, outcome: "understood", ideas, missing };
  // On topic, but nothing we can hold on to: ask again instead of guessing.
  if (!ideas.length && !/\bcall$/.test(topicId) && (care || !h.any("call")))
    return { ...base, outcome: "unclear", ideas, missing };
  return { ...base, outcome: "partial", ideas, missing };
}

/** Two hearings of the same sound that lead to different places must be settled by the patient. */
export function disagree(topicId: string, attempt: number, options: string[]): [string, string] | null {
  const kind = (o: Outcome) =>
    o === "misunderstood" ? "bad" : o === "understood" || o === "partial" ? "good" : null;
  const first = options[0];
  const a = kind(understand(topicId, attempt, first).outcome);
  if (!a) return null;
  const other = options.slice(1).find((o) => {
    const b = kind(understand(topicId, attempt, o).outcome);
    return b && b !== a;
  });
  return other ? [first, other] : null;
}

export type { Lang };
