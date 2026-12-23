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
  /[^.]*\b(me da (igual|flojera|lo mismo)|no me importa|i dont care|whatever you say|you want me to say|quieres que diga)\b[^.]*/g,
  /\b(pensaba|queria|planeaba|estuve a punto de|i (meant|planned|wanted|almost)( to)?)\b[^,.]*/g,
  /\b(la|lo|le|me|nos) (llevaron|llamaron)\b[^,.]*/g,
  // someone else's duty
  /\b(one|you|people|uno|una) (should|must|has to|have to|needs? to|ought to|debe\w*|tiene que)\b[^,.]*/g,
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

/**
 * The lists above never end, so the last word is the other way around: a yes
 * needs someone doing it. "I call", "my son takes me", "call now", "les marco".
 * "Calling is expensive" and "the right answer is call" have nobody doing anything.
 */
const FILL =
  "yes|yeah|yep|ok|okay|well|so|then|just|like|honestly|um|uh|er|oh|hmm|now|today|tonight|right away|right now|right then|immediately|at once|straight away|straight to(?: the)?|straight|asap|first|i think|i guess|i know|i believe|for sure|sure|no|and|but|or|please|definitely|really|probably|always|also|quickly|that same day|the same day|that day|same day|still|anyway|actually|better|even";
const SUBJECT =
  "i|we|he|she|they|you|somebody|someone|whoever is \\w+|(?:my|our|the|a) \\w+(?: who \\w+ \\w+)?";
const HELPS =
  "would|will|should|can|could|must|do|gotta|got to|have to|need to|needs to|want to|am|are|is going|going to|gonna|had better|id|ill|im|ive got|wed|were|hed|shed|theyd|theyll|hell|shell|let me|lets|got|gotta|try to|be|immediately|not wait and|dont wait(?: i)?";
const DOES =
  "call|calls(?! me\\b)|calling|phone|phones|phoning|ring|rings|ringing|dial|dials|dialing|contact|contacts|contacting|go|goes|going|head|heading|get|gets|give|gives|getting|take|takes|taking|drive|drives|driving|pick up|picks up|tells?(?! me\\b)|telling|let|lets|ask|asks|yell|yells|shout|scream|rush|run|see|reach|bring|brings|notify|report|have|ambulance|911|er|emergency|clinic|doctor|nurse";
const EN = new RegExp(
  `(?:^|[,.] ?|\\b(?:and|but|so|then|because|or)\\b ?)(?:(?:${FILL})[ ,]+)*(?:(?:${SUBJECT}) )?(?:(?:${HELPS}|${FILL})[ ,]+)*(?:${DOES})\\b(?! today would| now would|[^,.]*\\b(?:is|are|costs?|would|sounds?|seems?|feels?|takes|charges?) )`,
  "g",
);
const HACE =
  "llam(?:o|are|aria|amos|ariamos|aremos|a|an|e|en|emos|arlos|arles|arle)|marc(?:o|are|aria|amos|a|an|arles|arle)|habl(?:o|are|aria|amos|a|an|arles|arle)|avis(?:o|are|aria|amos|a|an)|voy|vamos|iria|ire|iriamos|va|van|corro|pido|pediria|pedimos|busco|consigo|contacto|digo|diria|pregunto|acudo|llev(?:a|an|en|o|e)|traen|salgo|grito|comunico|reporto|echo|doy|manejan?";
const ES = new RegExp(`(?<!\\b(?:se|si|cuando|como|de|del|siempre me)(?: \\w+)? )\\b(?:${HACE})\\b`, "g");
/** "Llamar ahora": short, and still a plan. Not when the sentence goes on to judge it. */
const PLAN =
  /(?:^|[,.] ?|\b(?:tengo que|tendria que|debo|deberia|quiero|necesito|puedo|voy a|toca|pues|si|yes|y|a) )(?:(?:hoy|ya|ahora|ahorita|de inmediato|luego luego|enseguida|inmediatamente|rapido)[ ,]+)*(?:llamar\w*|marcar\w*|hablar\w*|avisar\w*|contactar|acudir|ir(?:me)?|pedir|buscar)\b(?![^,.]*\b(?:es|sale|cuesta|seria|suena|da|me da)\b)/;
/** "Urgencias, ya." */
const BARE =
  /^(?:(?:hoy|ya|ahora|ahorita|mismo|de inmediato|si|yes|pues|a|al|la|el)[ ,]+)*(?:urgencias|hospital|clinica|911)(?:[ ,.]+(?:hoy|ya|ahora|ahorita|mismo|de inmediato))*[. ]*$/;
/** Said twice, or written the way an accent sounds. */
const spelled = (s: string) =>
  s
    .replace(/\b(\w+)( \1\b)+/g, "$1")
    .replace(/\b(col|kol)\b/g, "call")
    .replace(/\bfone\b/g, "phone")
    .replace(/\byam(o|a|en|e)\b/g, "llam$1");
export const acts = (said: string) => {
  const text = spelled(said);
  EN.lastIndex = ES.lastIndex = 0;
  return EN.test(text) || ES.test(text) || PLAN.test(text) || BARE.test(text);
};
