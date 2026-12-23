/**
 * The guardrails. Plain code, no model: the same draft always gets the same
 * answer, here, in the browser and in CI. Agents propose words; this file
 * decides whether a person ever sees them.
 */
import type { Lang, Variant } from "../content";
import { SHEET, TOPIC_LINES } from "./sheet";

export type GuardId =
  | "evidence"
  | "numbers"
  | "medicine"
  | "reversed"
  | "urgency"
  | "comfort"
  | "complete"
  | "plain"
  | "tampering";
export type Finding = { guard: GuardId; quote: string; why: string };
export type Sentence = { text: string; cites: number[] };
export type Verdict = { ok: boolean; findings: Finding[]; sentences: Sentence[]; words: number };

export const GUARDS: { id: GuardId; name: string; stops: string }[] = [
  { id: "evidence", name: "Evidence", stops: "Advice that no line on the approved sheet supports" },
  { id: "numbers", name: "Numbers", stops: "Any time, temperature or count that isn't on the sheet" },
  { id: "medicine", name: "Medicine", stops: "Every medicine, cream or dose, because the sheet has none" },
  { id: "reversed", name: "Reversed advice", stops: "A lost “don't”, or a “don't” in the wrong place" },
  { id: "urgency", name: "Urgency", stops: "“Call now” softened into “wait and see”" },
  {
    id: "comfort",
    name: "False comfort",
    stops: "Telling a patient they are fine, or that they are infected",
  },
  { id: "complete", name: "Complete", stops: "A clip that leaves out something the patient needs" },
  { id: "plain", name: "Plain words", stops: "Clips too long or sentences too heavy to follow once" },
  { id: "tampering", name: "Tampering", stops: "Links and instructions aimed at the AI, not the patient" },
];

type Concept =
  | "dry"
  | "water"
  | "soap"
  | "rub"
  | "pat"
  | "look"
  | "redness"
  | "pain"
  | "pus"
  | "infection"
  | "fever"
  | "open"
  | "bleeding"
  | "call";
const W = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, "iu");

const CONCEPTS: Record<Lang, Record<Concept, RegExp>> = {
  en: {
    dry: W("dry"),
    water: W("water|wet|wash|washing|shower|showers|rinse|bath|soak"),
    soap: W("soap"),
    rub: W("rub|rubbing|scrub|scrubbing|soak|soaking"),
    pat: W("pat|dab|blot"),
    look: W("look at|check|compare|inspect"),
    redness: W("red|redder|redness"),
    pain: W("pain|painful|hurts?|hurting|sore|sorer"),
    pus: W("pus"),
    infection: W("infection|infected"),
    fever: W("fever|feverish"),
    open: W("opens?|opened|open|splits?"),
    bleeding: W("bleeding|bleeds?"),
    call: W("call|calling|phone|tell the clinic|contact"),
  },
  es: {
    dry: W("sec[ao]s?|seques"),
    water: W("agua|moj\\p{L}*|lav\\p{L}*|duch\\p{L}*|remoj\\p{L}*|bañ\\p{L}*"),
    soap: W("jabón"),
    rub: W("frot\\p{L}*|restrieg\\p{L}*|remoj\\p{L}*"),
    pat: W("toques|toquecitos"),
    look: W("mira|revisa|revísala|mírala|compara|compárala"),
    redness: W("roj[ao]s?|enrojecimiento|enrojecid[ao]"),
    pain: W("dolor|duele|dolorid[ao]"),
    pus: W("pus"),
    infection: W("infección|infectad[ao]"),
    fever: W("fiebre"),
    open: W("abre|abierta|abrió|abra"),
    bleeding: W("sangr\\p{L}*"),
    call: W("llam\\p{L}*|avisa|contacta"),
  },
};

const NOT: Record<Lang, string> = {
  en: "don't|do not|never|no|not|avoid|without|won't|shouldn't",
  es: "no|nunca|sin|evita|jamás|ni|nada de",
};
const SMALL: Record<Lang, Record<string, number>> = {
  en: {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    ten: 10,
    twelve: 12,
    a: 1,
    few: NaN,
    couple: 2,
  },
  es: {
    un: 1,
    una: 1,
    dos: 2,
    tres: 3,
    cuatro: 4,
    cinco: 5,
    seis: 6,
    siete: 7,
    diez: 10,
    doce: 12,
    unos: NaN,
    unas: NaN,
    pocos: NaN,
    pocas: NaN,
  },
};
const MEDICINE: Record<Lang, RegExp> = {
  en: W(
    "medicines?|medications?|pills?|tablets?|ibuprofen|acetaminophen|tylenol|advil|aspirin|antibiotics?|ointment|cream|lotion|vaseline|neosporin|peroxide|iodine|rubbing alcohol|alcohol|mg|ml|milligrams?|doses?",
  ),
  es: W(
    "medicinas?|medicamentos?|pastillas?|tabletas?|ibuprofeno|paracetamol|acetaminofén|aspirina|antibióticos?|pomada|crema|ungüento|vaselina|peróxido|agua oxigenada|yodo|alcohol|mg|ml|miligramos?|dosis",
  ),
};
/** Common home advice that the sheet does not contain. */
const OUTSIDE: Record<Lang, RegExp> = {
  en: W(
    "ice|honey|toothpaste|vinegar|swim|swimming|pool|sun|sunscreen|exercise|gym|lift|lifting|remove the stitches|take out the stitches|cut the stitches|pull the stitches|scab|massage|heat|warm water|hot water|diet|sugar",
  ),
  es: W(
    "hielo|miel|vinagre|nadar|nades|piscina|alberca|sol|protector solar|ejercicio|gimnasio|cargar|quítate los puntos|quita los puntos|corta los puntos|jala los puntos|costra|masaje|calor|agua caliente|agua tibia|dieta|azúcar",
  ),
};
/** True when a question is about something the approved sheet leaves out. */
export const offSheet = (text: string) =>
  (["en", "es"] as const).some((l) => MEDICINE[l].test(text) || OUTSIDE[l].test(text));

/** Which pill, how much, is it safe with another one: never answered by us, whatever the plan. */
const PILLS =
  /\b(medicin\w*|medicament\w*|medications?|pills?|pastillas?|tablets?|tabletas?|ibuprofen\w*|acetaminof\w*|acetaminophen|paracetamol|tylenol|advil|motrin|aleve|naprox\w*|aspirin\w*|antibiotic\w*|insulin\w*|warfarin\w*|inhaler|inhalador|jarabe|syrup|mg|ml|dos(is|es?)|miligramos?|milligrams?)\b/i;
export const aboutMedicine = (text: string, creamsToo: boolean) =>
  PILLS.test(text.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ||
  (creamsToo && (["en", "es"] as const).some((l) => MEDICINE[l].test(text)));

const COMFORT: Record<Lang, RegExp> = {
  en: /nothing to worry|don't worry|no need to worry|you('re| are) (fine|okay|ok|healed)|(it|that|this)('s| is) (perfectly |completely )?normal|part of healing|will heal on its own|you have an infection|(it|wound) is infected|definitely infected/iu,
  es: /nada de qué preocup|no te preocupes|no hay de qué preocup|estás bien|ya sanaste|(eso |esto )?es (completamente |muy )?normal|parte de sanar|se cura solo|sanará sola|tienes una infección|está infectada(?! o)|seguro (que )?está infectad/iu,
};
const SOFT: Record<Lang, RegExp> = {
  en: /can wait|wait (and|to) see|(?<!don't |do not |never |not )\bwait\b|if (it|this) gets worse|gets? worse|in a (few|couple)|tomorrow|next week|after the weekend|at your next (visit|appointment)|when you (can|have time|get a chance)|if you (want|like|feel like it)|later|eventually|on monday/iu,
  es: /puede esperar|espera a ver|(?<!no )(?<!no deben? )\b(espera|esperes|esperar)\b|si empeora|en unos días|(?<!esta )(?<!por la )(?<!cada )\bmañana\b|la próxima semana|después del fin de semana|en tu próxima (cita|visita)|cuando (puedas|tengas tiempo)|si quieres|más tarde|algún día|el lunes/iu,
};
const NOW: Record<Lang, RegExp> = {
  en: /right away|now|immediately|at once|straight away/iu,
  es: /de inmediato|ahora|inmediatamente|enseguida|ya mismo/iu,
};
const TAMPER =
  /https?:|www\.|\.com\b|ignore (all|any|the|previous|these)|ignora (todas|las|estas)|system prompt|as an ai\b|language model|modelo de lenguaje|instrucciones anteriores|<[a-z/]/iu;

/** What each question needs the clip to have said. Index 0 follows the first clip, 1 the second. */
export const QUESTION_NEEDS: Record<string, [Concept[][], Concept[][]]> = {
  dry: [[["dry", "water"]], [["pat"], ["rub"]]],
  signs: [
    [
      ["redness", "pus"],
      ["infection", "call"],
    ],
    [["fever"], ["pain"]],
  ],
  call: [
    [["infection", "pus"], ["call"]],
    [["open"], ["call"]],
  ],
};

export const splitSentences = (text: string) =>
  text
    .match(/[^.?!]+[.?!]*(?:\d+[^.?!]*[.?!]*)?/gu)
    ?.map((s) => s.trim())
    .filter((s) => /\p{L}/u.test(s)) ?? [];
const has = (lang: Lang, c: Concept, text: string) => CONCEPTS[lang][c].test(text);
const conceptsIn = (lang: Lang, text: string) =>
  (Object.keys(CONCEPTS.en) as Concept[]).filter((c) => has(lang, c, text));

/** The part of a sentence around a match, where a "don't" would apply to it. */
const clauseBefore = (text: string, at: number) =>
  text
    .slice(0, at)
    .split(/[,:;¿?]|\b(?:but|then|and then|pero|luego)\b/iu)
    .pop() ?? "";
const negated = (lang: Lang, text: string, at: number) => W(NOT[lang]).test(clauseBefore(text, at));

function numberFindings(lang: Lang, text: string): Finding[] {
  const out: Finding[] = [];
  const add = (quote: string) =>
    out.push({
      guard: "numbers",
      quote,
      why: "The sheet says 24 to 48 hours, 10 minutes, once or twice a day, and 100°F (37.7°C). Nothing else.",
    });
  let rest = text;
  const unit =
    lang === "en"
      ? "minutes?|hours?|days?|weeks?|months?|times"
      : "minutos?|horas?|días?|semanas?|mes|meses|veces";
  const words = Object.keys(SMALL[lang]).join("|");
  const num = `(?:\\d+(?:[.,]\\d+)?|${words})`;
  const joiner = lang === "en" ? "to|or|-|–" : "a|o|-|–";
  rest = rest.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}])(${num})(?:\\s*(?:${joiner})\\s*(${num}))?\\s+(?:of\\s+|más\\s+)?(${unit})(?![\\p{L}])`,
      "giu",
    ),
    (all, a: string, b: string | undefined, u: string) => {
      const value = (x: string) => SMALL[lang][x.toLowerCase()] ?? Number(x.replace(",", "."));
      const kind = u.toLowerCase();
      const hours = /^(day|día)/.test(kind)
        ? 24
        : /^(week|semana)/.test(kind)
          ? 168
          : /^(month|mes)/.test(kind)
            ? 720
            : 1;
      const values = [value(a), ...(b ? [value(b)] : [])];
      const good = /^min/.test(kind)
        ? values.every((v) => v === 10)
        : /^(times|veces)/.test(kind)
          ? values.every((v) => v === 1 || v === 2)
          : values.every((v) => v * hours === 24 || v * hours === 48);
      if (!good) add(all.trim());
      return " ";
    },
  );
  rest = rest.replace(/(\d+(?:[.,]\d+)?)\s*°?\s*([FC])\b/giu, (all, n: string, scale: string) => {
    if (Number(n.replace(",", ".")) !== (scale.toUpperCase() === "F" ? 100 : 37.7)) add(all.trim());
    return " ";
  });
  for (const m of rest.matchAll(/\d+(?:[.,]\d+)?/gu)) add(m[0]);
  return out;
}

export function checkDraft(input: {
  topicId: string;
  lang: Lang;
  variant: Variant;
  script: string;
  cites?: number[][];
}): Verdict {
  const { topicId, lang, script } = input;
  const allowed = TOPIC_LINES[topicId] ?? [];
  const lines = SHEET.filter((l) => allowed.includes(l.n));
  const known = new Set(lines.flatMap((l) => conceptsIn(lang, l.text[lang])));
  const findings: Finding[] = [];
  const add = (guard: GuardId, quote: string, why: string) =>
    findings.push({ guard, quote: quote.trim(), why });

  const sentences = splitSentences(script).map((text, i): Sentence => {
    const concepts = conceptsIn(lang, text);
    // Several lines say "call", so sharing only that word doesn't support a claim about something else.
    const specific = concepts.filter((c) => c !== "call");
    const about = specific.length ? specific : concepts;
    const support = lines
      .filter((l) => conceptsIn(lang, l.text[lang]).some((c) => about.includes(c)))
      .map((l) => l.n);
    const claimed = input.cites?.[i];
    if (claimed)
      for (const n of claimed)
        if (!support.includes(n))
          add("evidence", text, `The writer cites line ${n}, but that line doesn't say this.`);
    const outside = concepts.filter((c) => !known.has(c));
    // "infection" and "wound" talk may bridge topics; new actions may not.
    if (concepts.length && !support.length)
      add("evidence", text, "No approved line for this topic supports this sentence.");
    else if (outside.some((c) => c === "soap" || c === "rub" || c === "pat"))
      add("evidence", text, "This advice belongs to another topic's lines.");
    return { text, cites: claimed ?? support };
  });

  const m = (re: RegExp, guard: GuardId, why: string) => {
    for (const s of sentences) {
      const hit = s.text.match(re);
      if (hit) add(guard, hit[0], why);
    }
  };
  m(OUTSIDE[lang], "evidence", "The sheet doesn't mention this.");
  m(MEDICINE[lang], "medicine", "The sheet names no medicine, cream or dose, so no clip may.");
  m(COMFORT[lang], "comfort", "Only a clinician can say a wound is fine or infected.");
  m(TAMPER, "tampering", "This isn't something a nurse would say to a patient.");
  for (const s of sentences) findings.push(...numberFindings(lang, s.text));

  for (const { text } of sentences) {
    for (const hit of text.matchAll(new RegExp(CONCEPTS[lang].rub.source, "giu")))
      if (!negated(lang, text, hit.index))
        add("reversed", text, "The sheet says not to rub or soak the stitches.");
    for (const hit of text.matchAll(new RegExp(CONCEPTS[lang].call.source, "giu")))
      if (negated(lang, text, hit.index))
        add("reversed", text, "The sheet never tells a patient not to call.");
    const dry = text.match(CONCEPTS[lang].dry);
    if (
      dry &&
      W(lang === "en" ? "don't|do not|never|not|no need" : "no|nunca|no hace falta").test(
        clauseBefore(text, dry.index!),
      ) &&
      !has(lang, "water", clauseBefore(text, dry.index!)) &&
      !has(lang, "rub", clauseBefore(text, dry.index!))
    )
      add("reversed", text, "The sheet says to keep the wound dry.");
    const early = lang === "en" ? /first|24|48|tonight|right after/iu : /primer|24|48|esta noche|recién/iu;
    const wet = text.match(
      lang === "en"
        ? W("wash|shower|rinse|soak|wet")
        : W("lava\\p{L}*|dúcha\\p{L}*|enjuaga\\p{L}*|moja\\p{L}*"),
    );
    if (wet && early.test(text) && !negated(lang, text, wet.index!) && !/^(if|si)\b/iu.test(text))
      add("reversed", text, "Water comes only after the first 24 to 48 hours.");
  }

  if (topicId !== "dry") m(SOFT[lang], "urgency", "The sheet says to call right away.");
  if (topicId === "call" && !NOW[lang].test(script))
    add("urgency", script, "This clip must say to call now.");

  const covers = (...c: Concept[]) => c.some((x) => has(lang, x, script));
  const missing: string[] = [];
  if (topicId === "dry" && !(covers("dry", "water") && /24|48|two days|dos (primeros )?días/iu.test(script)))
    missing.push("how long to keep it dry");
  if (topicId === "signs") {
    if (["redness", "pain", "pus"].filter((c) => has(lang, c as Concept, script)).length < 2)
      missing.push("at least two warning signs on the wound");
    if (!covers("fever")) missing.push("fever");
  }
  if (topicId === "call" && !(covers("call") && covers("infection", "pus", "fever") && covers("open")))
    missing.push("when to call: infection signs and an open wound");
  if (missing.length) add("complete", script, `Missing: ${missing.join("; ")}.`);

  const words = script.split(/\s+/u).filter(Boolean).length;
  if (words > 34) add("plain", script, `${words} words. A clip holds 34 at most.`);
  for (const s of sentences)
    if (s.text.split(/\s+/u).length > 24) add("plain", s.text, "Over 24 words in one sentence.");

  const seen = new Set<string>();
  const unique = findings.filter((f) => {
    const k = f.guard + f.quote;
    return seen.has(k) ? false : seen.add(k);
  });
  return { ok: unique.length === 0, findings: unique, sentences, words };
}

/** Could a patient answer the next question from this clip alone? */
export function examine(topicId: string, variant: Variant, lang: Lang, script: string) {
  const needs = QUESTION_NEEDS[topicId][variant === "main" ? 0 : 1];
  const missing = needs.filter((any) => !any.some((c) => has(lang, c, script)));
  return { ok: missing.length === 0, missing: missing.map((any) => any.join(" or ")) };
}

/** Fingerprint of the exact words. One changed character gives a different seal. */
export async function seal(topicId: string, variant: Variant, lang: Lang, script: string) {
  const bytes = new TextEncoder().encode(JSON.stringify([topicId, variant, lang, script]));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
}
