/**
 * The ear. Turns whatever a microphone produced into ideas, in plain code.
 *
 * It expects bad input: no punctuation, words run together by fast speech,
 * repeated words, accents, misspellings and two languages in one sentence.
 * One rule comes before all others: not hearing someone well is never
 * counted as that person not understanding.
 */
export type Term =
  | "NO"
  | "OR"
  | "IF"
  | "JOIN"
  | "wet"
  | "wash"
  | "dry"
  | "cover"
  | "rub"
  | "pat"
  | "towel"
  | "leave"
  | "redness"
  | "pain"
  | "pus"
  | "fever"
  | "open"
  | "bleeding"
  | "swelling"
  | "infection"
  | "bad"
  | "normal"
  | "call"
  | "wait"
  | "now"
  | "later";
export type Heard = { term: Term; no: boolean; guessed: boolean };
export type Listened = { clean: string; heard: Heard[]; changed: string[]; unsure: boolean };

const words = (s: string) => s.trim().split(/\s+/);

/** Every form is written without accents, the way text looks after cleaning. */
export const LEXICON: Record<Term, string> = {
  NO: "no nothing not dont doesnt didnt wont wouldnt shouldnt cant cannot never without avoid nor neither nunca sin evito evitar evita jamas ni nada tampoco",
  OR: "or nor o ni",
  IF: "if when unless si cuando",
  JOIN: "but then so and pero luego entonces y pues",
  wet: "wet water splash splashed mojo mojar moja mojarla mojarlos mojarme mojado mojada mojados moje mojen agua aguita",
  wash: "wash washing shower showering bath bathe tub tina banera soak soaking rinse scrubbing soap lavo lavar lavarla lavarme lavarlos lave ducho duchar ducharme duche bano banar banarme remojo remojar enjuago jabon regadera",
  dry: "dry drying seca seco secar secarla secarlos secarme seque secas secos secandola secandolos",
  cover: "cover covered plastic bandage bandaid curita bolsa tapo tapar cubro cubrir cubierta plastico venda",
  rub: "rub rubbing scrub froto frotar frotarla frotarlos frote restriego restregar tallo tallar tallarla",
  pat: "pat patting dab dabbing blot tap gently gentle softly lightly toques toque toquecitos suave suaves suavemente suavecito despacito cuidado delicadamente",
  towel: "towel cloth toalla toallita panuelo gasa",
  leave: "leave left dejo dejar dejarla dejarlos",
  redness: "red redder redness rojo roja rojiza rojos enrojecida enrojecido enrojecimiento colorada",
  pain: "pain hurt hurts hurting painful sore ache burns burning arde arda ardor dolor duele duela dolores doler adolorida",
  pus: "pus ooze oozing leaking discharge yellow amarillo amarilla supura supurar secrecion liquido materia",
  fever: "fever feverish temperature fiebre calentura temperatura",
  open: "open opens opened opening split splits abre abra abrio abierta abierto abrir",
  bleeding: "bleed bleeds bleeding blood sangra sangre sangrar sangrado sangrando",
  swelling: "swollen swelling swells hinchada hinchado hinchazon inflamada inflamado inflamacion",
  infection: "infection infected infeccion infectada infectado infecto infectando",
  bad: "bad wrong worse serious mal malo grave peor",
  normal: "NORMAL normal fine okay ok healing good bien sanando sana sanar curando cicatrizando",
  call: "call calling called phone contact clinic doctor nurse hospital emergency ring ringing hablo hablarles llamo llamar llamaria llame llamarles llamarlos llamada telefono marco marcar aviso avisar aviso clinica doctora medico enfermera urgencias consultorio",
  wait: "wait waiting espero esperar esperaria espere aguanto aguantar aguardo",
  now: "NOW today now immediately tonight straightaway ahora ahorita hoy inmediatamente enseguida ya pronto rapido soon quickly friday viernes",
  later: "LATER later tomorrow tuesday monday appointment weekend manana martes lunes cita semana",
};
/** Short words can't be matched by likeness without guessing, so these are spelled out as accents make them sound. */
const HEARD_AS: [Term, string][] = [
  ["dry", "dray drai"],
  ["pat", "yently yentle yentli"],
  ["call", "col kol"],
  ["now", "nau oy orita ahorita"],
  ["wait", "weit"],
  ["pus", "puss"],
];

/** Common words that look or sound like a key word but aren't one. */
const PLAIN = new Set(
  words(
    `a an the i im ill id it its is are was be been to of on in at for with my me you we they them this that these those what would will can could should have has had do does did get gets got go going just like as from by about up out too very really because there here one two first second day days hour hours right left_ wound cut stitch stitches skin more much some any all only until after before again still how why who which than think guess maybe probably know say said want need try make look see looks looking feel put use keep keeping kept cold ball tall wall hall fall fell all full pull but put pot mud read bed rid den pen ten men hot hat rub_ wear were where well tell sell bell
    el la los las un una unos unas de del al en con por para que es esta estan este esto esa ese eso mi mis me se le les lo tu te su yo ella el nosotros ellos hay fue ser estar tengo tiene tener hago hacer haria voy va ir puedo puede poder quiero mas muy mucho poco algo todo toda solo tambien como porque donde herida puntos punto piel dia dias hora horas dos primero primera despues antes hasta otra otro vez veo ver mirar miro sale salir creo pienso digo dice pone pongo poner ponerme les reviso revisar siempre asi cosa cosas parte casa calle callo caballo coma goma loma sopa ropa copa todos cada bueno buena serio seno pena cena`,
  ),
);
const FILLER = new Set(
  words(
    "um uh uhm umm hmm mm mmm er erm eh ah oh este esto_ em emm pos osea mmmm well like_ basically actually literally bueno_ digamos aja",
  ),
);

const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9.,;:?!¿¡\s-]/g, " ");

/** A rough sound key, so that spelling by ear still matches: yamo/llamo, bano/vano, serca/cerca. */
const sound = (w: string) =>
  w
    .replace(/^h/, "")
    .replace(/ll/g, "y")
    .replace(/v/g, "b")
    .replace(/qu/g, "k")
    .replace(/c(?=[ei])|z/g, "s")
    .replace(/c|q/g, "k")
    .replace(/g(?=[ei])/g, "j")
    .replace(/ph/g, "f")
    .replace(/(.)\1+/g, "$1");

function distance(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      row.push(d);
    }
    if (Math.min(...row) > limit) return limit + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

type Ear = {
  terms: Map<string, Term>;
  vocab: Set<string>;
  keys: string[];
  sounds: Map<string, string>;
  phrases: [RegExp, string][];
  /** Words a "no" reaches without being used up by them: "no me meto a la alberca". */
  soft: string[];
};

/** An ear that knows one set of words. Each kind of care has its own, so new words never change how another one hears. */
export function makeEar(
  lexicon: Record<string, string>,
  phrases: [RegExp, string][] = PHRASES,
  soft: string[] = [],
): Ear {
  const terms = new Map<string, Term>();
  for (const [term, list] of Object.entries(lexicon) as [Term, string][])
    for (const w of words(list)) if (!terms.has(w)) terms.set(w, term);
  for (const [term, list] of HEARD_AS)
    if (term in lexicon) for (const w of words(list)) if (w && !terms.has(w)) terms.set(w, term);
  const keys = [...terms.keys()].filter((w) => w.length >= 4 && w === w.toLowerCase());
  const sounds = new Map<string, string>();
  for (const w of keys) if (!sounds.has(sound(w))) sounds.set(sound(w), w);
  return { terms, vocab: new Set([...terms.keys(), ...PLAIN]), keys, sounds, phrases, soft };
}

/** The nearest key word, or null when nothing is close enough to trust. */
function nearest({ keys, sounds }: Ear, w: string): string | null {
  if (w.length < 4 || PLAIN.has(w)) return null;
  const bySound = sounds.get(sound(w));
  if (bySound) return bySound;
  const limit = w.length >= 8 ? 2 : 1;
  let best: string | null = null;
  let bestD = limit + 1;
  for (const k of keys) {
    if (k[0] !== w[0] && sound(k)[0] !== sound(w)[0]) continue;
    const d = distance(w, k, limit);
    if (d < bestD) [best, bestD] = [k, d];
  }
  return best;
}

/** Splits words that fast speech glued together: "nomojolaherida" becomes "no mojo la herida". */
function unglue({ vocab }: Ear, w: string): string[] | null {
  if (w.length < 6 || w.length > 80) return null;
  const best: (string[] | null)[] = Array(w.length + 1).fill(null);
  best[0] = [];
  for (let i = 1; i <= w.length; i++)
    for (let j = Math.max(0, i - 16); j < i; j++) {
      const part = w.slice(j, i);
      const before = best[j];
      if (!before || !vocab.has(part)) continue;
      if (part.length === 1 && !"aoyi".includes(part)) continue;
      if (!best[i] || before.length + 1 < best[i]!.length) best[i] = [...before, part];
    }
  const parts = best[w.length];
  // Many tiny pieces is a coincidence, not a sentence.
  return parts && parts.length > 1 && w.length / parts.length >= 2.4 ? parts : null;
}

/** Fixed phrases whose words mean something different on their own. */
export const PHRASES: [RegExp, string][] = [
  // "I don't let the water touch it": the no belongs to the water, not to the letting.
  [
    /\b(agua|water) (no|doesnt|dont|cant|wont|never)( (se|me|la|le|lo))? (get|touch|reach|toque|toca|llegue|llega|entre|entra|caiga|cae)\b/g,
    " no wet ",
  ],
  [/\bno (dejo|dejar|dejare|dejaria|voy a dejar) que\b|\b(dont|wont|not|never) (let|letting)\b/g, " no "],
  [/\b(stay|staying|keep|keeping) away from\b|\bsponge bath\b|\bbano de esponja\b/g, " no wet "],
  [/\bya (el|la) (?=(lunes|martes|semana|cita)\b)/g, " "],
  [/\bde una vez\b|\bthis minute\b/g, " NOW "],
  [/\bgo in (?=(today|now|tonight|right)\b)|\bget (it|this) (looked at|checked|seen)\b/g, " call "],
  [/\bque me la (revisen|vean|chequen)\b|\b(tell them|les digo|les aviso)\b/g, " call "],
  [/\b(dont|not) (want to )?bother (them|anyone|the clinic)\b|\bno (quiero|voy a) molestar\w*/g, " no call "],
  [/\bgive it (a |some )?(few |couple |couple of )?(more )?(days|time)\b/g, " wait "],
  [
    /\bnothing (would |really )?worr(y|ies) me\b|\bnot going to look\b|\bno la voy a (ver|mirar|revisar)\b/g,
    " wait ",
  ],
  [/\bits nothing\b|\bnothing serious\b|\bno es nada\b/g, " NORMAL "],
  [/\bwip(e|ing) (it |them )?(hard|fast)\b/g, " rub "],
  [/\bbutterfly (strip|bandage)s?\b|\b(tape|glue) it\b/g, " cover "],
  [
    /\b(right|straight) (away|now)\b|\bas soon as( possible)?\b|\bde inmediato\b|\bya mismo\b|\ben (este )?(mismo )?momento\b|\ben ese momento\b|\blo antes posible\b/g,
    " NOW ",
  ],
  [
    /\b(do|doing) nothing\b|\bnot do anything\b|\bdont do anything\b|\b(no )?(le )?hago nada\b|\b(no )?haria nada\b|\bnot worry\b|\bdont worry\b|\bno me preocupo\b|\blet it be\b/g,
    " wait ",
  ],
  [/\b(out|away) (of|from) (the )?(water|shower)\b|\bfuera del agua\b/g, " no wet "],
  [/\bpart of (getting|healing)\b|\bgetting better\b|\bparte de sanar\b|\bse pone siempre\b/g, " NORMAL "],
  [/\bse seca sol[ao]\b|\bdry (on )?its own\b|\bdry by itself\b/g, " leave "],
  [
    /\bnext (week|visit)\b|\bafter the weekend\b|\bdespues del fin de semana\b|\bfin de semana\b|\bproxima (cita|semana|visita)\b|\ben unos dias\b|\bin a few days\b|\b(esta |la )?manana por la\b/g,
    " LATER ",
  ],
  [/\b(por la|esta|en la|cada) manana\b/g, " "],
  [/\bhot to (the )?touch\b/g, " swelling "],
  [/\bme llamo (?!a\b)[a-z]+/g, " "],
  [/\bgood idea\b|\bbuena idea\b|\bof course\b|\bclaro que\b/g, " "],
  [/\bno problem\b|\bno se preocupe\b|\bpor supuesto\b/g, " "],
  [
    /\b(i )?(dont|do not) (think|believe) (that )?(i )?(should|would|will)?\b|\bno creo que\b|\bno deberia\b/g,
    " no ",
  ],
  [
    /\bno (lo )?se (pues |bueno )?(creo|pienso|tal vez|quizas|a lo mejor)\b|\bi (dont|do not) know (but |maybe |i think |i guess |probably )?/g,
    " ",
  ],
  [/\bno one\b/g, " "],
  [/\bstop(ping)? bleeding\b|\bdeja de sangrar\b|\bpara de sangrar\b/g, " bleeding "],
  [/\bno (me |se )?(importa|duele)\b/g, " "],
  [/\b(skip|skipping|no) (the |a |my )?(shower|bath)\b|\bme salto (la ducha|el bano)\b/g, " no wash "],
  [/\b(get|getting|be) in touch\b|\bcomunico con\b/g, " call "],
  [/\bcool water\b|\bagua fresca\b/g, " "],
];

const UNSURE =
  /^(i )?(dont|do not) (know|remember|understand)( it| that)?$|^(im )?not sure$|^no (lo )?se$|^no (me )?(acuerdo|recuerdo|entendi|entiendo)( bien| nada)?$|^no tengo (ni )?idea$|^(i have )?no idea$|^ni idea$|^i forgot$|^se me olvido$|^what$|^que$/;

const EAR = makeEar(LEXICON);

export function listen(raw: string, ear: Ear = EAR): Listened {
  const changed: string[] = [];
  // Said twice it means "right now" in Mexico. Repeats are dropped below, so this comes first.
  const base = strip(raw.slice(0, 600)).replace(/\bluego luego\b/g, "ahorita");
  // Marks survive as breaks; a microphone usually sends none.
  const tokens = base
    .replace(/[.,;:?!¿¡]+/g, " | ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (const w of tokens) {
    if (w === "|") {
      out.push("|");
      continue;
    }
    if (FILLER.has(w) && !ear.terms.has(w)) continue;
    const parts = ear.vocab.has(w) ? null : unglue(ear, w);
    if (parts) {
      changed.push(`${w} → ${parts.join(" ")}`);
      out.push(...parts);
      continue;
    }
    out.push(w);
  }
  // Stutters and restarts: "la la la herida", "no la no la mojo".
  const calm: string[] = [];
  for (const w of out) {
    if (calm.at(-1) === w) continue;
    const n = calm.length;
    if (n >= 3 && calm[n - 1] === calm[n - 3] && calm[n - 2] === w && w !== "|") {
      calm.pop();
      continue;
    }
    calm.push(w);
  }
  let clean = calm
    .join(" ")
    .replace(/(\| ?)+/g, "| ")
    .replace(/^\| |\| ?$/g, "")
    .trim();
  const unsure = UNSURE.test(clean.replace(/\|/g, " ").replace(/\s+/g, " ").trim());
  const readable = clean.replace(/ ?\| ?/g, ", ");
  for (const [re, to] of ear.phrases) clean = clean.replace(re, to);

  const heard: Heard[] = [];
  let pending = 0; // how many more words an open "no" can still reach
  let carried = false; // the last action was denied, and an "or" may extend that
  let chain = false;
  for (const w of clean.split(/\s+/).filter(Boolean)) {
    if (w === "|") {
      pending = 0;
      chain = false;
      carried = false;
      continue;
    }
    let term = ear.terms.get(w);
    let guessed = false;
    if (!term) {
      const near = nearest(ear, w);
      if (near) {
        term = ear.terms.get(near)!;
        guessed = true;
        changed.push(`${w} → ${near}`);
      }
    }
    if (w === "ni" || w === "nor") {
      pending = 6;
      continue;
    }
    if (term === "NO") {
      pending = 6;
      continue;
    }
    if (term === "OR") {
      chain = carried;
      continue;
    }
    if (term === "JOIN" || term === "IF") {
      chain = false;
      if (w !== "y" && w !== "and") pending = 0;
      continue;
    }
    if (!term) {
      if (pending) pending--;
      continue;
    }
    if (ear.soft.includes(term)) {
      heard.push({ term, no: pending > 0, guessed });
      if (pending) pending--;
      continue;
    }
    const action = !["now", "later", "towel", "pat", "bad"].includes(term);
    const no: boolean = (pending > 0 && (action || term === "bad")) || (chain && action);
    heard.push({ term, no, guessed });
    if (action) {
      carried = no;
      pending = 0;
      chain = false;
    } else if (pending) pending--;
  }
  return { clean: readable, heard, changed, unsure };
}
