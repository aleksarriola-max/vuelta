/**
 * Is it a promise? "I call today if I remember" has every right word and
 * promises nothing. Three things take a promise away: a maybe, a condition
 * that isn't what was asked about, and something else that comes first. A
 * correction takes back what was said before it.
 *
 * None of these is a wrong answer. Alma asks one more question, and the reply
 * settles it.
 */

import { acts, who } from "./who";

/** Lower case, no accents, except that "sí" stays apart from "si". Commas and full stops are kept. */
const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bsí(?!\p{L})/gu, "yes")
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/[;:!?¡¿\n]+/g, ".")
    .replace(/\.{2,}/g, ",")
    .replace(/\s+/g, " ")
    .trim();

const TAKES_BACK =
  /\b(actually,? no|no,? (sorry|wait|perdon|espera|mejor dicho)|wait,? no|i mean|scratch that|digo|mejor dicho|bueno,? (yes|no|si))\b[ ,.]*((sorry|perdon|wait|espera)\b[ ,.]*)*/g;
/** What is left after the last "no, sorry". The whole answer, if nothing follows it. */
export function lastWord(raw: string): string {
  const text = flat(raw);
  const cut = [...text.matchAll(TAKES_BACK)].at(-1);
  const rest = cut ? text.slice(cut.index + cut[0].length).trim() : "";
  return cut && cut.index > 0 && rest.split(" ").length >= 2 ? rest : raw;
}

const MAYBE =
  /\b(maybe|perhaps|possibly|probably|(i |we )?(might|may)(?= (call|go|tell))|(im )?not sure|tal vez|talvez|quizas?|a lo mejor|puede que|posiblemente|probablemente|igual y)\b/g;
const CALL =
  /\b(call|calls|calling|phone|tell|contact|help|ayuda|llam\w*|marc\w+|habl\w+|avis\w+|911|er|emergency|emergencias?|urgencias|hospital|ambulance|ambulancia|clinica?)\b/;

/** The case each "what do you do, and when?" describes. "If it opens, I call" repeats the question; it adds no condition. */
const ASKED: Record<string, [RegExp, RegExp]> = {
  call: [/pus|yellow|amarill|infec|\bred|roj/, /open|abr|abier|split|edge|borde/],
  "burn.call": [/swell|swoll|hinch|pus/, /\bred|roj|line|streak|raya/],
  "head.call": [/vomit|throw|devuel|head|cabeza/, /wake|despert|sleep|dorm|dorm/],
  "cast.call": [/numb|blue|dorm|dorm|azul|finger|dedo/, /tight|apriet|pain|duel|dolor/],
  "ankle.call": [/numb|cold|dorm|frio/, /walk|camin|week|semana/],
  "surgery.call": [/yellow|amarill|eye|ojo/, /fever|fiebre|calentur|leak|supur|pus/],
  "csection.call": [/head|cabeza|light|luc|luz/, /leg|pierna|swoll|swell|hinch/],
  "heart.call": [/pillow|almohad|breath|respir/, /ankle|tobill|swell|swoll|hinch|shoe|zapat/],
  "asthma.call": [/rib|costill|chest|pecho|skin|piel/, /lip|labi|blue|azul/],
  "sugar.call": [/confus|dizz|mare|sugar|azucar/, /wake|despert/],
  "pneumonia.call": [/breath|respir/, /blue|azul|finger|dedo|punta/],
  "stomach.call": [/blood|sangr/, /better|mejor|two days|dos dias/],
};
/** Words that ask for more than the question did. */
const MORE =
  /\b(too|also|other|otr[ao]|only|worse|more|hours?|still|tomorrow|keeps?|at all|tambien|solo|nomas|peor|empeor\w*|mas|horas?|sigue|siga|manana)\b/;
const SAME = /\b(that|this|thats|happens?|eso|esto|esa|ese|asi|pasa|pasara|sucede)\b/;
/** Things people do first that take long enough to matter. */
const FIRST =
  /\b(sleep|nap|rest|eat|dinner|lunch|breakfast|work|shower|bath|movie|tv|finish|duermo|dormir|siesta|descanso|ceno|cenar|como|comer|desayuno|trabaj\w+|bano|banarme|ducho|termino|acabo|pelicula|tele)\b/;
const REFUSED = /\b(no|not|dont|wont|never|without|sin|ni|deja|dejo|leave|stop)\b( \w+){0,3}$/;

/** Questions about what someone thinks, not about what they will do. */
const OPINION = /^(signs|asthma\.trigger)$/;

/** A clause runs to the next comma, or to the call itself. */
const CLAUSE = `((?: (?!(?:i|we|id|they)?\\b ?${CALL.source})[^\\s,.]+)+)`;
const addsTo = (asked: RegExp, clause: string) =>
  !!clause.trim() && !SAME.test(clause) && (!asked.test(clause) || MORE.test(clause));

/** "If they can't wake me, they call." The question said that part, and its "can't" isn't about the call. */
export function withoutTheCase(topicId: string, attempt: number, raw: string): string {
  const asked = ASKED[topicId]?.[attempt - 1];
  if (!asked) return raw;
  const text = flat(raw);
  const rest = text
    .replace(new RegExp(`(?:^|(?<=[,.] ?))(?:if|si|when|cuando)\\b${CLAUSE}`, "g"), (all, clause) =>
      addsTo(asked, clause) ? all : " ",
    )
    .trim();
  return rest && rest !== text ? rest : raw;
}

export type Doubt = "for sure" | "now" | "call";
type Found = { doubt: Doubt | null; firm: string };

/**
 * `repaired` is the answer after the ear fixed glued or misspelled words, if it had to.
 * `firm` is the same answer without its maybes, conditions and delays, to read together with the next one.
 */
export function promise(topicId: string, attempt: number, raw: string, repaired = ""): Found {
  let text = flat(raw);
  let doubt: Doubt | null = null;
  const drop = (re: RegExp, why: Doubt, really: (m: RegExpMatchArray) => boolean = () => true) => {
    for (const m of [...text.matchAll(re)].reverse())
      if (really(m)) {
        doubt = why;
        text = `${text.slice(0, m.index)} ${text.slice(m.index! + m[0].length)}`;
      }
  };
  // "It may be infected" is the right answer, not a doubt.
  if (!OPINION.test(topicId)) drop(MAYBE, "for sure");
  const asked = ASKED[topicId]?.[attempt - 1];
  if (asked) {
    // Not them, not now, or not a yes.
    const plan = who(raw, text, CALL);
    if (plan.doubt) return { doubt: plan.doubt, firm: plan.text };
    if (![plan.text, flat(withoutTheCase(topicId, attempt, plan.text)), repaired].some(acts))
      return { doubt: "for sure", firm: raw };
    // Waiting by the phone after calling is not waiting to call.
    text = text.replace(/\b(while|mientras)( \w+){0,6}/g, " ");
    // "Even if it doesn't hurt" makes a promise stronger.
    text = text.replace(
      /\b(even (if|when|though)|aunque|incluso si|aun si)\b( (?!(i|we|yo)\b)[^\s,.]+)*/g,
      " ",
    );
    // "Si llamo", typed without its accent, is a yes.
    text = text.replace(/^si (?=(llam|claro|les|los|voy|marc|avis|habl))/, "yes ");
    const adds = (clause: string) => addsTo(asked, clause);
    drop(/\b(unless|provided|a menos que|salvo que|excepto si)\b[^,.]*/g, "for sure");
    drop(new RegExp(`\\b(?:only |solo |nada mas )?(?:if|si)\\b${CLAUSE}`, "g"), "for sure", (m) =>
      adds(m[1]),
    );
    drop(
      new RegExp(`\\b(?:when|cuando|once|as soon as|en cuanto|apenas|una vez que)\\b${CLAUSE}`, "g"),
      "now",
      (m) => adds(m[1].replace(/\b(possible|i can|i see|pueda|vea|veo)\b/g, "that")),
    );
    drop(
      new RegExp(`\\b(?:after|despues de|antes de)\\b${CLAUSE}`, "g"),
      "now",
      (m) => !/^ (that|calling|eso|llamar)/.test(m[1]),
    );
    // "I eat dinner, then I call."
    const at = text.search(CALL);
    const before = at > 0 ? text.slice(0, at) : "";
    const first = before.match(FIRST);
    if (first && !REFUSED.test(before.slice(0, first.index))) {
      doubt = "now";
      text = text.slice(at);
    }
  }
  return { doubt, firm: doubt ? text.replace(/\s+/g, " ").trim() : raw };
}

/** "Yes, for sure", in reply to "would you do that for sure?". */
export const insists = (raw: string) =>
  /^(yes|yeah|yep|sure|definitely|for sure|always|of course|si|claro|seguro|siempre|segurisimo|por supuesto)\b/.test(
    flat(raw),
  ) && !/\b(if|si|but|pero|unless|maybe|sometimes|a veces|tal vez)\b/.test(flat(raw).replace(/^si\b/, ""));
