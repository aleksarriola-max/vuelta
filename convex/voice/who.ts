/**
 * "I call my sister now" has the call and the now, and nobody at the clinic
 * knows. Six ways to say the right words without saying "I will": the wrong
 * person, the past, someone else's duty, repeating what the nurse said, asking
 * back, and a polite no. Each one gets a question, never a miss.
 *
 * Works on the plain text that `promise` makes: lower case, no accents.
 */
const FAMILY =
  "sisters?|brothers?|sons?|daughters?|kids?|husband|wife|mom|mum|mother|dad|father|parents|aunt|uncle|cousins?|friends?|neighbou?rs?|boss|work|job|grandma|grandmother|grandpa|family|girlfriend|boyfriend|partner|pastor|roommate|landlord|teacher|coach|coworkers?|" +
  "herman[ao]s?|hij[ao]s?|espos[ao]|marido|mujer|mama|papa|papas|padres|ti[ao]s?|prim[ao]s?|amig[ao]s?|vecin[ao]s?|comadre|compadre|jef[ae]|trabajo|abuel[ao]|suegr[ao]|familia|novi[ao]|pareja|cunad[ao]|sobrin[ao]|patron|patrona|maestr[ao]|companer[ao]|roomie|google|internet|facebook";
const TO_FAMILY = new RegExp(
  `\\b(?:call|calls|calling|phone|ring|text|message|tell|ask)(?: up)? (?:to )?(?:(?:my|our|the|a) )?(?:\\w+ )?(?:${FAMILY})\\b` +
    `|\\b(?:llam\\w*|habl\\w*|marc\\w*|avis\\w*|dig\\w*|decir\\w*|pregunt\\w*|escrib\\w*)(?: \\w+)? a (?:(?:mi|mis|un|una|el|la|los|tu) )?(?:\\w+ )?(?:${FAMILY})\\b`,
  "g",
);

/** The whole clause goes, because all of it is about another time, another person or a no. */
const NOT_ME_NOW: RegExp[] = [
  // the past
  /\b(last (time|week|month|year)|yesterday|(la otra|la ultima|esa) vez|la semana pasada|el (mes|ano) pasado|ayer)\b[^,.]*/g,
  /\b(i )?(already|ya) (called|told|went|llame|les llame|le llame|hable|fui|avise)\b[^,.]*/g,
  /\b(pensaba|queria|planeaba|estuve a punto de|i (meant|planned|wanted|almost)( to)?)\b[^,.]*/g,
  /\b(la|lo|le|me|nos) (llevaron|llevo|llamaron)\b[^,.]*/g,
  // someone else's duty
  /\b(one|you|they|people|uno|una) (should|must|has to|have to|needs? to|ought to|debe\w*|tiene que)\b[^,.]*/g,
  /\b(hay que|se debe\w*|se tiene que|se supone|supposed to)\b[^,.]*/g,
  /(^|[,.] ?)(people|everyone|everybody|anyone|a person|la gente|las personas|uno|cualquiera|todos)\b[^,.]*/g,
  // a polite no
  /\b(dont|do not|didnt) (think|believe|feel)\b[^,.]*/g,
  /\bno (creo|pienso|siento)\b[^,.]*/g,
  /\bno (vale la pena|hace falta|es necesario|es para tanto)\b[^,.]*/g,
  /\b(was|were) going to\b[^,.]*/g,
  /\biba a (llamar|hablar|marcar|avisar|ir)\b[^,.]*/g,
  /\b(i doubt|dudo|as if i|like im going to|ni que)\b[^,.]*/g,
  /\b(so )?why (call|bother|would i|should i)\b[^,.]*/g,
  /\b(llamar|calling)\b[^,.]* (es|is|seria|would be) [^,.]*(tonter\w*|ridicul\w*|silly|dumb|stupid|pointless|a waste|molestia|lata|exager\w*|bother|trouble|too much|overkill|rude)\b[^,.]*/g,
];
/** What the nurse said. It counts for nothing by itself, and takes nothing from a plan of their own. */
const TOLD =
  /\b(said|says|told|dijo|dijeron|dijiste|dice|dicen|explico)( (me|us|nos))?( that i)?( should| have)? (to|que|call|go)\b[^,.]*/g;
/** Being shy about it isn't a no. */
const SORRY =
  /\b(i )?(don['’]?t|do not) (want|like|mean) to (bother|disturb)( \w+)?|\bno (quiero|me gusta) molestar\w*|\b(yo )?no hablo (bien |mucho |nada de )?(el )?(ingl[eé]s|espa[nñ]ol)|\bme da (mucha )?(pena|verg[uü]enza)\b/gi;
export const withoutShyness = (raw: string) => raw.replace(SORRY, " ").trim() || raw;
const OR_NOT = /(^|[.] ?)[^.]*\b(or what|or not|o que|o no|verdad|is that right|right|correct|cierto)[.]?$/g;
const ASKS =
  /(^|[,.] ?)(so )?(should|do|would|can|could|must|is it|debo|deberia|tengo que|hay que|puedo)\b(?! llamar(les)?[.,]? (si|yes))[^,.]*/g;

export type Who = { text: string; doubt: "for sure" | "call" | null };

/** `raw` still has its question marks. `text` doesn't. */
export function who(raw: string, text: string, calls: RegExp): Who {
  let doubt: Who["doubt"] = null;
  let left = text.replace(SORRY, " ");
  for (const re of NOT_ME_NOW) left = left.replace(re, " , ");
  const own = left.search(calls);
  left = left.replace(TOLD, (all, ...m) => (own >= 0 && own < (m.at(-2) as number) ? all : " , "));
  const question = /\?/.test(raw);
  left = left.replace(OR_NOT, " , ");
  if (question) left = left.replace(ASKS, " , ");
  // A bare "I call them now?" is still a question.
  if (question && /\?\s*$/.test(raw) && !/[,.]/.test(raw.replace(/[?¿.\s]+$/, ""))) left = " ";
  const before = calls.test(text) || /\b(called|told|went|fui)\b/.test(text);
  if (!calls.test(left) && before) doubt = "for sure";
  const told = left.replace(TO_FAMILY, " ");
  if (told !== left && !calls.test(told)) doubt = "call";
  if (told !== left) left = told;
  return { text: left.replace(/(\s*,\s*)+/g, ", ").replace(/^[\s,]+|[\s,]+$/g, ""), doubt };
}
