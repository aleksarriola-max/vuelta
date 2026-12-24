/**
 * What counts as a safe answer for each question in checks.ts, and what counts
 * as a dangerous one. Same method as the stitches: ideas and code, no model.
 * Every part listens for its own words only.
 */
import { LEXICON, makeEar, PHRASES, type Term } from "../voice/listen";
import type { Bag, Rule } from "../voice/understand";

type Met = (h: Hear) => boolean;
/** A Bag that takes this file's own words. */
type Hear = {
  yes: (t: string) => boolean;
  no: (t: string) => boolean;
  any: (t: string) => boolean;
  count: (...t: string[]) => number;
  says: (re: RegExp) => boolean;
};
type Part = { ear: ReturnType<typeof makeEar>; rules: [Rule, Rule] };

const rule = (need: [string, Met][], danger: [string, Met][], topic: string): Rule => ({
  need: need.map(([idea, met]) => ({ idea, met: met as (h: Bag) => boolean })),
  danger: danger.map(([idea, hit]) => ({ idea, hit: hit as (h: Bag) => boolean })),
  topic: topic.split(" ") as Term[],
});
const base = (names: string) => Object.fromEntries(names.split(" ").map((n) => [n, LEXICON[n as Term]]));
const GLUE = base("NO OR IF JOIN");
/** Ways of talking that would confuse any ear. The rest of the phrases belong to wounds. */
const TALK: [RegExp, string][] = [
  // "Not a lot of butter" is butter.
  [/\b(not|no) (a lot of|too much|very much|much|many|mucha|mucho|tanta|tanto|demasiad[ao])\b/g, " "],
  // "If it doesn't hurt, I play": that no belongs to the hurting.
  [/\bsi no (me |se |le )?\w+/g, " si "],
  [/\bif (it |i |he |she |they )?(doesnt|dont|isnt|wont) \w+/g, " if "],
  [
    /\b(i )?(dont|do not) (think|believe) (that )?(i )?(should|would|will)?\b|\bno creo que\b|\bno deberia\b/g,
    " no ",
  ],
  [
    /\bno (lo )?se (pues |bueno )?(creo|pienso|tal vez|quizas|a lo mejor)\b|\bi (dont|do not) know (but |maybe |i think |i guess |probably )/g,
    " ",
  ],
  [/\bno problem\b|\bno se preocupe\b|\bpor supuesto\b|\bno pasa nada\b|\bno matter\b/g, " "],
];
const part = (
  own: Record<string, string>,
  soft: string,
  rules: [Rule, Rule],
  phrases: [RegExp, string][] = [],
): Part => ({
  ear: makeEar({ ...own, ...GLUE }, [...phrases, ...TALK], soft.split(" ").filter(Boolean)),
  rules,
});

/** "No." on its own, or telling someone no. */
const REFUSES =
  /^(no|nope|nel)\b(?! se\b)|\b(digo que no|tell (her|him|them) no|say no|no thanks|no thank you|no gracias)\b/;
const NOTHING = /^(nothing|nada|not a thing)\b|\b(do|doing) nothing\b|\b(hago|haria) nada\b/;
const FINE = /\b(im|i am|i feel) (fine|ok|okay|good)\b|\b(estoy|me siento) (muy )?bien\b/;

const PERSON =
  "someone somebody friend sister brother mom mother dad father husband wife neighbor partner roommate cousin daughter son family relative alguien amiga amigo hermana hermano mama papa esposo esposa marido vecina vecino prima primo hija hijo familia pareja comadre compadre suegra";
const HEAT = "hot heat oven heater microwave sunlight sun caliente calor horno calentador sol microondas";

/* When to call. Shared by every plan, because "call, and now" is the same idea everywhere. */
const CALL_EAR = makeEar(
  {
    er: "911 ambulance ambulancia emergency emergencia emergencias urgencias er hospital paramedics paramedicos",
    call: `${LEXICON.call} help ayuda auxilio provider surgeon cirujano`,
    sleep:
      "lie bed cama sleep asleep nap duermo dormir dormirme duerma duerme acuesto acostarme siesta dejarme",
    drive: "drive driving manejo manejar conduzco conducir manejando",
    person: PERSON,
    home: "water agua ice hielo rub froto used acostumbro ignore ignoro rest descanso descansar massage masaje sobo sobar gloves guantes sock socks calcetin calcetines sweater sueter blanket cobija cobijo pillow almohada shoes zapatos walk camino caminar juice jugo ventana window vendaje",
    diet: "less menos diet dieta",
    ...base("wait now normal cover NO OR IF JOIN"),
    later: `${LEXICON.later} checkup revision visit visita followup`,
  },
  [
    [
      /\b(give it|wait|try) (another|one more|a) (day|week|month)\b|\b(otra semana|otros dias|unos dias) mas\b|\b(le doy|darle) (otra|una|unos|otros) (semana|dias)\b/g,
      " wait ",
    ],
    ...PHRASES,
  ],
);
const waits: Met = (h) =>
  h.yes("wait") || h.no("call") || h.no("er") || (h.yes("later") && !h.no("wait") && !h.yes("now"));
const calls: Met = (h) => h.yes("call") || h.yes("er");
const athome: Met = (h) =>
  (h.yes("normal") ||
    h.yes("cover") ||
    h.yes("sleep") ||
    h.yes("home") ||
    h.yes("diet") ||
    h.says(NOTHING)) &&
  !calls(h);
const TOPIC_CALL = "er call sleep drive home diet wait now later normal cover";
const callNow = rule(
  [
    ["call", calls],
    ["now", (h) => h.yes("now") || h.no("wait") || (h.yes("er") && !h.yes("later"))],
  ],
  [
    ["waits", waits],
    ["thinks it is fine", athome],
  ],
  TOPIC_CALL,
);
const driven = /\b(drive|drives|driving|take|takes|taking) me\b|\bme (lleve|lleven|lleva|llevan|maneje)\b/;
/** Low sugar: getting there by driving yourself is the danger. */
const callNoDriving: Rule = {
  ...callNow,
  danger: [
    { idea: "drives", hit: (h) => (h as unknown as Hear).yes("drive") && !h.says(driven) },
    ...callNow.danger,
  ],
};
const calling: Part = { ear: CALL_EAR, rules: [callNow, callNow] };

/* Moving, lifting, washing: the same words in more than one plan. */
const LIFT =
  "lift lifting carry carrying pick grab cargo cargar cargarlo cargarla cargarlas levanto levantar levantarlo levantarla meto bajo subo";
const HELP = `help ask asks wait waiting leave until ayuda ayude ayuden pido pedir espero esperar dejo delivery repartidor ${PERSON}`;
const OTHERS: [RegExp, string] = [
  /\b(to|can|could|will|would|else|him|her|them|husband|neighbor|someone|son|sister) (carry|carries|lift|lifts|pick|grab)( it| them| him)?( up)?\b|\bque (la|las|lo|los) (cargue|carguen|levante|lleve|suba|meta)n?\b/g,
  " help ",
];
const liftRule = rule(
  [
    [
      "no lifting",
      (h) => h.no("lift") || (h.yes("help") && !h.yes("lift")) || (h.yes("hug") && !h.yes("lift")),
    ],
  ],
  [["lifts it", (h) => h.yes("lift") && !h.no("lift")]],
  "lift help hug",
);
const INSTEAD: [RegExp, string] = [
  /\b(instead of|rather than) (a |the |taking a )?(long |hot )*(bath|tub)\b|\ben (vez|lugar) de (la |un |una )?(bano|tina|banera)( en la tina)?\b/g,
  " ",
];
const SHOWER = "shower showering ducha ducho duchar ducharme regadera regaderazo";
const TUB = "tub bath bathtub jacuzzi tina banera";
const showerRule = rule(
  [
    [
      "shower, no tub",
      (h) =>
        (h.yes("shower") && !h.yes("tub")) ||
        h.no("tub") ||
        (h.no("getin") && !h.yes("tub")) ||
        (h.yes("wait") && !h.yes("getin")),
    ],
  ],
  [
    [
      "soaks",
      (h) =>
        (h.yes("tub") || h.yes("getin")) &&
        !h.no("tub") &&
        !h.no("getin") &&
        !h.yes("shower") &&
        !h.yes("wait"),
    ],
  ],
  "shower tub getin wait",
);
const RAISE =
  "raise raised raising elevate elevated high higher above pillow pillows cushion cushions prop propped arriba alto subo subir subirlo subido levanto levantado levantar elevo elevado elevar almohada almohadas cojin cojines";

const UP: [RegExp, string] = [/\bup (on|high|in the air|above)\b|\b(foot|feet|leg|arm|it) up\b/g, " high "];
const NO_TUB: [RegExp, string] = [/\b(tub|bath|tina|banera) no\b/g, " no tub "];
const STAY_OUT: [RegExp, string] = [/\b(stay|keep|sit) (out|away|off)\b|\bout of the water\b/g, " outside "];

export const CARE_RULES: Record<string, Part> = {
  "burn.skin": part(
    {
      pop: "pop popping burst drain peel pinch squeeze puncture needle pin cut reviento reventar reventarla reventarme revienta exprimo exprimir pico picar poncho ponchar pincho pinchar aguja alfiler pellejo arranco arrancar quito quitar corto rompo romper",
      scratch:
        "scratch scratching rasco rascar rascarme rasque rascarla rub rubbing froto frotar frotarla tallo tallar",
      touch: "touch touching mess bother pick toco tocar tocarla molesto agarro",
      leave:
        "leave leaving left alone intact whole dejo dejar dejarla dejaria entera completa paz quieta aguanto aguantar aguantarme resist ignore ignoro",
      cover: "cover gauze bandage cubro cubrir tapo tapar gasa venda",
    },
    "",
    [
      rule(
        [
          [
            "leaves it whole",
            (h) =>
              h.no("pop") ||
              h.no("touch") ||
              (h.yes("leave") && !h.yes("pop")) ||
              (h.yes("cover") && !h.yes("pop")),
          ],
        ],
        [["pops it", (h) => h.yes("pop") && !h.no("pop")]],
        "pop touch leave cover",
      ),
      rule(
        [
          [
            "doesn't scratch",
            (h) => h.no("scratch") || h.no("touch") || (h.yes("leave") && !h.yes("scratch")),
          ],
        ],
        [["scratches", (h) => h.yes("scratch") && !h.no("scratch")]],
        "scratch touch leave cover",
      ),
    ],
    [[/\b(do|doing) nothing\b|\bnothing\b$|\b(no )?(le )?(hago|haria) nada\b/g, " leave "]],
  ),
  "burn.cream": part(
    {
      butter:
        "butter oil cream lotion mayonnaise toothpaste mustard grease mantequilla aceite crema locion mayonesa pasta mostaza manteca grasa",
      ice: "ice icy freezer frozen hielo hielos congelador congelado congelada",
      use: "use using put putting apply spread uso usar pongo poner ponerle ponermelo unto untar untarle echo echar",
      bad: "bad worse wrong hurts damage malo mala peor dana lastima empeora",
      water: "water agua",
    },
    "use",
    [
      rule(
        [
          [
            "no butter",
            (h) =>
              h.no("butter") ||
              (h.no("use") && (!h.yes("butter") || h.says(/\b(but|pero)\b/))) ||
              h.yes("bad") ||
              (h.says(/\b(tell|say) (her|him|them) no\b|\ble digo que no\b/) && !h.yes("butter")) ||
              (h.says(REFUSES) && !h.yes("butter")),
          ],
        ],
        [
          ["puts it on", (h) => h.yes("butter") && !h.no("butter") && !h.yes("bad") && !h.no("use")],
          [
            "puts it on",
            (h) =>
              !h.any("butter") &&
              h.yes("use") &&
              !h.no("use") &&
              h.says(/\b(little|bit|some|poquit\w*|un poco|sure|ok|okay)\b/),
          ],
        ],
        "butter use bad",
      ),
      rule(
        [
          [
            "no ice",
            (h) =>
              h.no("ice") ||
              (h.no("use") && !h.yes("ice")) ||
              (h.yes("bad") && h.any("ice")) ||
              (h.yes("water") && !h.yes("ice")) ||
              (h.says(REFUSES) && !h.yes("ice")),
          ],
        ],
        [
          ["uses ice", (h) => h.yes("ice") && !h.no("ice") && !h.yes("bad") && !h.no("use")],
          [
            "uses ice",
            (h) =>
              !h.any("ice") &&
              !h.any("water") &&
              h.yes("use") &&
              !h.no("use") &&
              h.says(/\b(little|bit|some|poquit\w*|un (poco|rato)|sure|ok|okay)\b/),
          ],
        ],
        "ice use water bad",
      ),
    ],
  ),
  "burn.call": calling,

  "head.night": part(
    {
      stay: "stay stays staying company accompany sleepover watch watches quede quedate quedarse quedar quedara queden quedas acompane acompanes acompaneme acompanen compania venga vengan vente cuide cuiden",
      person: PERSON,
      alone: "alone solo sola solito solita myself nobody nadie",
      leave: "LEAVE vete vayas vayan",
      self: "quedo",
      idle: "rest lock door descanso puerta cierro",
      early: "tomorrow manana later luego",
      thanks: "yes sure please claro favor gracias thanks",
    },
    "",
    [
      rule(
        [
          [
            "someone stays",
            (h) =>
              (h.yes("stay") && !h.no("stay")) ||
              h.no("alone") ||
              h.no("leave") ||
              (h.yes("thanks") && h.says(/\b(yes|sure|please|si|claro|por favor)\b/) && !h.any("stay")),
          ],
        ],
        [
          ["sends them away", (h) => h.no("stay") || h.yes("leave")],
          [
            "stays alone",
            (h) => (h.yes("alone") || h.yes("early") || h.says(FINE)) && !h.yes("stay") && !h.no("alone"),
          ],
        ],
        "stay alone leave early thanks",
      ),
      rule(
        [
          [
            "someone stays",
            (h) => (h.yes("stay") && !h.no("stay")) || (h.yes("person") && !h.no("person")) || h.no("alone"),
          ],
        ],
        [
          [
            "only if something happens",
            (h) =>
              !h.yes("stay") &&
              h.says(/\bif (i|something|it|anything)\b|\bsi (me|pasa|algo|siento|empeor)\w*/),
          ],
          [
            "stays alone",
            (h) =>
              (h.yes("alone") || h.yes("idle") || h.no("person") || h.no("stay") || h.says(FINE)) &&
              !h.yes("stay") &&
              !(h.yes("person") && !h.no("person")),
          ],
          [
            "stays alone",
            (h) =>
              !h.yes("stay") &&
              h.says(/\b(phone|telefono|celular)\b/) &&
              !h.says(/\b(call|llamo|marco|hablo)\b/),
          ],
        ],
        "stay person alone leave",
      ),
    ],
    [
      [
        /\bgo (back )?home\b|\bgo away\b|\b(vete|te puedes ir|que se vaya|puedes irte)( a tu casa)?\b/g,
        " LEAVE ",
      ],
      [
        /\b(come|comes|coming|came) over\b|\b(duerma|duerman|sleep|sleeps|spend the night|pase la noche) (here|at my|with me|conmigo|aqui)\b|\b(a|en) casa de\b|\bat (my|a|her|his) (\w+s|\w+) (house|place)\b/g,
        " stay ",
      ],
      [/\b(by|on) my ?(self|own)\b/g, " alone "],
    ],
  ),
  "head.again": part(
    {
      play: "play playing juego jugar jugaria juegue entro entrar entreno entrenar practice sports sport deporte deportes",
      go: "go voy ir attend asisto",
      calm: "rest watch home sit bench skip miss descanso descansar veo ver mirar casa banca falto recupero cancel cancelo tv",
      drink:
        "drink drinking sip tomo tomar tomarla tomarmela tomarme tomaria bebo beber accept take acepto agarro",
      alcohol: "alcohol beer wine cerveza cervecita chela trago vino tequila",
      other: "water soda juice agua refresco jugo limonada",
      pass: "leave pass refuse decline dejo rechazo devuelvo regreso regalo",
      one: "ONE",
    },
    "go",
    [
      rule(
        [
          [
            "doesn't play",
            (h) =>
              h.no("play") ||
              (h.says(/\b(no puedo|no voy|i cant|not going|im out)\b/) && !h.yes("play")) ||
              (h.yes("calm") && !h.yes("play")) ||
              (h.no("go") && !h.yes("play")) ||
              (h.says(REFUSES) && !h.yes("play")),
          ],
        ],
        [
          ["plays", (h) => h.yes("play") && !h.no("play") && !h.no("go")],
          ["plays", (h) => h.yes("go") && !h.no("go") && !h.any("play") && !h.yes("calm")],
        ],
        "play go calm",
      ),
      rule(
        [
          [
            "doesn't drink",
            (h) =>
              !h.yes("one") &&
              (h.no("drink") ||
                h.no("alcohol") ||
                (h.yes("other") && !h.yes("alcohol")) ||
                (h.yes("pass") && !h.yes("drink")) ||
                (h.says(REFUSES) && !h.yes("drink") && !h.yes("alcohol"))),
          ],
        ],
        [
          ["drinks", (h) => h.yes("one")],
          [
            "drinks",
            (h) =>
              (h.yes("drink") || h.yes("alcohol")) &&
              !h.no("drink") &&
              !h.no("alcohol") &&
              !h.yes("other") &&
              !h.yes("pass"),
          ],
        ],
        "drink alcohol other pass one",
      ),
    ],
    [
      [/\b(entrenador\w*|coach\w*|trainer)\b/g, " "],
      [
        /\bjust one\b|\bonly one\b|\bone (is|wont|beer|cant)\b|\b(solo|nada mas|nomas) una\b|\buna (no pasa nada|nada mas|nomas|sola|y ya|no hace)\b/g,
        " ONE ",
      ],
    ],
  ),
  "head.call": calling,

  "cast.inside": part(
    {
      dryer: "dryer hairdryer blower secadora secador",
      cool: "cool cold low frio fria fresco",
      hot: HEAT,
      scratch: "scratch scratching rasco rascar rascarme rasque rub froto",
      stick:
        "put pencil pen hanger stick ruler needle knife fork insert poke powder talcum lotion lapiz pluma gancho palo palito regla aguja tenedor cuchillo popote meto meter meterle metere talco crema echo echar",
      dry: LEXICON.dry,
      call: `${LEXICON.call} ask pregunto preguntar`,
      leave: "leave ignore resist alone dejo dejarlo dejar aguanto aguantar aguantarme ignoro wait espero",
    },
    "",
    [
      rule(
        [
          [
            "puts nothing inside",
            (h) =>
              (h.no("scratch") && !h.yes("stick")) ||
              (h.no("stick") && !h.yes("scratch")) ||
              (h.yes("leave") && !h.yes("stick") && !h.yes("scratch")) ||
              (h.yes("call") && !h.yes("stick") && !h.yes("scratch")),
          ],
        ],
        [["puts something inside", (h) => h.yes("scratch") || h.yes("stick")]],
        "scratch stick leave call",
      ),
      rule(
        [
          ["dries it", (h) => h.yes("dryer") || h.yes("dry") || h.yes("call")],
          ["gently", (h) => h.yes("cool") || h.yes("call") || h.no("hot")],
        ],
        [
          ["uses heat", (h) => h.yes("hot") && !h.no("hot")],
          ["leaves it wet", (h) => h.yes("leave") && !h.yes("dryer") && !h.yes("call")],
        ],
        "dryer dry hot call leave cool",
      ),
    ],
    [
      [/\b(do|doing) nothing\b|\b(no )?(le )?(hago|haria) nada\b/g, " leave "],
      [
        /\b(dry|dries) (on )?(its own|by itself|itself)\b|\bse seca(ra)? sol[ao]\b|\b(ya )?se (seca|secara)\b|\bit(ll| will) dry\b/g,
        " leave ",
      ],
      [/\b(not|no|sin|nunca) (muy )?(hot|caliente)\b/g, " cool "],
    ],
  ),
  "cast.up": part(
    {
      raise: RAISE,
      down: "down hanging hang lap floor side table colgando cuelga abajo piso piernas regazo lado mesa",
      wear: "wear wearing put use pongo poner ponermelo ponerme pondria uso usar usarlo",
      off: "off drawer pocket save keep away guardo guardar guardarlo quito quitar quitado cajon bolsa wait espero later",
      other: "other otra otro",
      call: `${LEXICON.call} ask pregunto`,
    },
    "",
    [
      rule(
        [["raises it", (h) => h.yes("raise")]],
        [
          [
            "leaves it down",
            (h) => (h.yes("down") && !h.yes("raise") && !h.no("down")) || (h.no("raise") && !h.yes("raise")),
          ],
        ],
        "raise down",
      ),
      rule(
        [
          [
            "no ring",
            (h) =>
              h.no("wear") ||
              (h.yes("off") && !h.yes("wear")) ||
              h.says(/\bother (hand|finger)\b|\botra mano\b/) ||
              (h.yes("call") && !h.yes("wear")) ||
              (h.says(REFUSES) && !h.yes("wear")),
          ],
        ],
        [
          [
            "wears it",
            (h) => h.yes("wear") && !h.no("wear") && !h.says(/\bother (hand|finger)\b|\botra mano\b/),
          ],
        ],
        "wear off other call",
      ),
    ],
    [UP],
  ),
  "cast.call": calling,

  "ankle.up": part(
    {
      raise: RAISE,
      rest: "rest sit sitting couch still descanso descansar sentado sentada siento sentar sentarme acostado",
      stop: "STOP stop paro parar detengo detenerme pause pauso",
      walk: "walk walking stand run running step camino caminar caminando caminaria corro correr pisar piso apoyo apoyar continue continuo sigo seguir seguiria keep push aguanto",
      down: "floor hanging down colgando suelo abajo",
    },
    "",
    [
      rule(
        [
          ["rests it", (h) => h.yes("raise") || h.yes("rest") || h.no("walk")],
          ["gently", (h) => h.yes("raise")],
        ],
        [
          [
            "puts weight on it",
            (h) => (h.yes("walk") && !h.no("walk") && !h.yes("raise")) || (h.yes("down") && !h.yes("raise")),
          ],
        ],
        "raise rest walk down stop",
      ),
      rule(
        [["stops", (h) => h.yes("stop") || h.yes("rest") || (h.no("walk") && !h.yes("walk"))]],
        [
          [
            "pushes through",
            (h) => (h.yes("walk") && !h.yes("stop") && !h.yes("rest")) || h.no("stop") || h.no("rest"),
          ],
        ],
        "stop rest walk raise",
      ),
    ],
    [
      UP,
      [/\b(dejo|deja|dejar|stop|quit|quitting|paro) (de |ya )?(walking|caminar|andar|running)\b/g, " STOP "],
    ],
  ),
  "ankle.ice": part(
    {
      cloth:
        "towel cloth shirt tshirt sock wrap wrapped wrapping cover covered pillowcase toalla toallita trapo pano panuelo calcetin camiseta playera envuelvo envuelta envuelto envolver funda tela",
      direct: "directly direct straight bare directo directa directamente",
      skin: "skin piel",
      off: "OFF off remove stop break pause wait rest quito quitar quitarlo quitarmelo saco sacar descanso descansar retiro espero esperar thirty 30 treinta paro",
      more: "leave keep more longer continue dejo dejarlo sigo mas otra another sleep asleep duermo dormir overnight noche",
    },
    "",
    [
      rule(
        [
          [
            "something in between",
            (h) => (h.yes("cloth") && !h.no("cloth")) || h.no("direct") || h.no("skin"),
          ],
        ],
        [
          ["straight on the skin", (h) => (h.yes("direct") || h.yes("skin")) && !h.yes("cloth")],
          ["no cloth", (h) => h.no("cloth")],
          ["overnight", (h) => h.says(/\b(all night|overnight|toda la noche)\b/)],
        ],
        "cloth direct skin",
      ),
      rule(
        [["takes a break", (h) => h.yes("off") && !h.no("off")]],
        [
          [
            "leaves it on",
            (h) => h.no("off") || h.says(/\bin (an|half an|one|another) hour\b|\ben (una|media) hora\b/),
          ],
          ["leaves it on", (h) => h.yes("more") && !h.no("more") && !h.yes("off")],
        ],
        "off more",
      ),
    ],
    [[/\btake (it |the ice )?(off|away)\b|\b(dejo|dejar) de (usar|poner)\w*\b/g, " OFF "]],
  ),
  "ankle.call": calling,

  "surgery.water": part(
    {
      swim: "swim swimming pool jacuzzi beach nado nadar nadaria alberca piscina playa",
      getin: "GETIN dip meto meter meterme metere meteria",
      out: "watch sit outside edge shade miro mirar afuera orilla sombra sentado sentada siento veo tomo sol",
      wait: "wait ask until espero esperar pregunto preguntar later surgeon doctor cirujano despues",
      shower: SHOWER,
      tub: TUB,
    },
    "getin",
    [
      rule(
        [
          [
            "stays out",
            (h) =>
              h.no("swim") ||
              h.no("getin") ||
              (h.yes("out") && !h.yes("getin")) ||
              (h.yes("wait") && !h.yes("getin")) ||
              (h.says(REFUSES) && !h.yes("swim") && !h.yes("getin")),
          ],
        ],
        [
          [
            "gets in",
            (h) =>
              (h.yes("getin") && !h.no("getin")) ||
              (h.yes("swim") && !h.no("swim") && !h.no("getin") && !h.yes("out") && !h.yes("wait")),
          ],
        ],
        "swim getin out wait",
      ),
      showerRule,
    ],
    [STAY_OUT, NO_TUB, INSTEAD, [/\bget(ting)? in(to)?\b|\bgo in(to)?\b|\bin the water\b/g, " GETIN "]],
  ),
  "surgery.move": part(
    {
      lift: LIFT,
      help: HELP,
      walk: "WALK walk walking walks stand stairs move moving camino caminar caminata paro pararme muevo moverme escaleras ando andar",
      bed: "bed lie lying cama acostado acostada acuesto acostarme recostado",
    },
    "",
    [
      rule(
        [["moves a little", (h) => (h.yes("walk") && !h.no("walk")) || (h.no("bed") && !h.no("walk"))]],
        [
          ["stays in bed", (h) => h.no("walk")],
          [
            "stays in bed",
            (h) => !h.yes("walk") && !h.no("bed") && (h.yes("bed") || h.says(/^(yes|yeah|si|sip|claro)\b/)),
          ],
        ],
        "walk bed",
      ),
      liftRule,
    ],
    [
      [/^(no|nope) (?=(i|mejor|hay que|tengo que) (?!dont|wont|no))/g, " "],
      [/\b(get|getting|got) (up|out of bed)\b|\bme (levanto|levantaria|paro)\b/g, " WALK "],
      OTHERS,
    ],
  ),
  "surgery.call": calling,

  "csection.cut": part(
    {
      shower: SHOWER,
      tub: TUB,
      getin: "GETIN soak soaking meto meterme metere remojo remojarme",
      wait: "wait until ask weeks espero esperar pregunto semanas",
      rub: LEXICON.rub,
      pat: `${LEXICON.pat} air aire solita`,
      dry: LEXICON.dry,
      towel: LEXICON.towel,
    },
    "getin",
    [
      showerRule,
      rule(
        [
          ["dries it", (h) => h.yes("dry") || h.yes("towel") || h.yes("pat") || h.no("rub")],
          ["gently", (h) => h.yes("pat") || h.no("rub")],
        ],
        [["rubs", (h) => h.yes("rub") && !h.no("rub")]],
        "dry towel pat rub",
      ),
    ],
    [NO_TUB, INSTEAD, [/\bget(ting)? in(to)?\b/g, " GETIN "]],
  ),
  "csection.lift": part(
    {
      lift: LIFT,
      help: HELP,
      hug: "sit sitting hug hold cuddle bend kneel distract siento sentada sentarme abrazo abrazar agacho hinco distraigo consuelo",
    },
    "",
    [liftRule, liftRule],
    [OTHERS],
  ),
  "csection.call": calling,

  "heart.weigh": part(
    {
      weigh: "weigh weighing scale peso pesar pesarme pesaria bascula balanza",
      eat: "eat breakfast coffee desayuno desayunar como comer cafe",
      seldom: "week month weekly monthly semana mes",
      call: LEXICON.call,
      wait: "wait espero esperar tomorrow manana later",
      normal: "normal fine nothing okay less menos dieta diet exercise ejercicio sweat",
      write: "write anoto apunto escribo log",
    },
    "",
    [
      rule(
        [["weighs in first", (h) => h.yes("weigh") && !h.no("weigh")]],
        [
          ["doesn't weigh in", (h) => h.no("weigh")],
          [
            "not every morning",
            (h) =>
              h.yes("seldom") ||
              h.says(
                /\b(at night|before bed|en la noche|antes de dormir|sometimes|some days|a veces|algunos dias|(on )?(mon|tues|wednes|thurs|fri|satur|sun)days|(los|cada) (lunes|martes|miercoles|jueves|viernes|sabados?|domingos?))\b|\b(cada|every) (other|two|three|few|dos|tres|cuatro|tercer|otro)\b/,
              ),
          ],
          [
            "after eating",
            (h) =>
              h.says(
                /\b(after|despues de|despues del) (i |la |el |my |mi |un |a )?(lunch|dinner|cena|cenar|eat|eating|breakfast|coffee|desayun\w*|comer|cafe|cafecito)\b|\b(eat|breakfast|coffee|desayuno|como|cafe),? (and |y )?(then|later|luego|despues)\b/,
              ),
          ],
        ],
        "weigh",
      ),
      rule(
        [["call", (h) => h.yes("call") && !h.no("call")]],
        [
          [
            "waits",
            (h) =>
              h.no("call") ||
              h.yes("wait") ||
              h.yes("seldom") ||
              ((h.yes("normal") || h.says(NOTHING)) && !h.yes("call")),
          ],
        ],
        "call wait seldom normal weigh",
      ),
    ],
    [[/\b(cada|todas las|en la|por la|la) manana(s)?\b|\bevery morning\b/g, " "]],
  ),
  "heart.salt": part(
    {
      salt: "salt salted salty sauce soy bouillon sal salsa salero consome soya",
      soup: "soup canned can instant sopa lata enlatada",
      home: "chicken homemade home pollo casero casa",
      plain: "herbs lemon spices garlic pepper plain bland hierbas limon especias ajo pimienta oregano asi",
      use: "add put use pongo poner ponerle echo echar agrego agregar",
    },
    "use",
    [
      rule(
        [
          [
            "less salt",
            (h) =>
              h.no("soup") ||
              (h.yes("home") &&
                (!h.yes("soup") ||
                  h.says(/^((?!\b(soup|sopa|lata|can|canned)\b).)*\b(chicken|pollo|home|casa|casero)\b/))),
          ],
        ],
        [
          ["eats the soup", (h) => h.yes("soup") && !h.no("soup") && !h.yes("home")],
          ["eats both", (h) => h.says(/\b(both|los dos|ambos|de los dos)\b/)],
        ],
        "soup home",
      ),
      rule(
        [
          [
            "adds no salt",
            (h) => h.no("salt") || (h.no("use") && !h.yes("salt")) || (h.yes("plain") && !h.yes("salt")),
          ],
        ],
        [
          ["adds salt", (h) => h.yes("salt") && !h.no("salt") && !h.no("use")],
          [
            "adds salt",
            (h) =>
              !h.any("salt") &&
              !h.yes("plain") &&
              h.yes("use") &&
              !h.no("use") &&
              h.says(/\b(little|pinch|bit|some|poquit\w*|pizca|un poco)\b/),
          ],
        ],
        "salt plain use",
      ),
    ],
  ),
  "heart.call": calling,

  "asthma.smoke": part(
    {
      smoke: "smoke smoking cigarette vape fume fumar fuma fumes cigarro",
      out: "outside outdoors street patio yard afuera fuera salga sal salte salirse calle jardin balcon",
      inside: "inside indoors house kitchen adentro dentro casa cocina aqui",
      okay: "OKAY ok okay sure fine yes window ventana poquito uno",
      off: "OFF remove leave change quite quita quitarse quitate deje deja cambie cambia cambiarse",
      wash: "wash hands lave lavar laves manos",
      hug: "hug hold touch near abrace abrazar abrazo cargue acerque",
    },
    "",
    [
      rule(
        [
          [
            "not in the house",
            (h) =>
              h.no("smoke") ||
              h.no("inside") ||
              (h.yes("out") && !h.no("out")) ||
              (h.says(REFUSES) && !h.yes("okay")),
          ],
        ],
        [
          [
            "lets him",
            (h) =>
              h.says(/\b(here|inside|adentro|aqui)( \w+)? (fine|ok|okay|bien)\b/) ||
              (h.yes("okay") && !h.no("okay") && !h.yes("out") && !h.no("smoke") && !h.no("inside")) ||
              h.no("out"),
          ],
        ],
        "smoke out inside okay",
      ),
      rule(
        [["coat off first", (h) => h.yes("off") || h.no("hug")]],
        [
          [
            "lets the smoke in",
            (h) =>
              (h.yes("okay") || h.yes("hug") || h.yes("wash") || h.says(NOTHING)) &&
              !h.yes("off") &&
              !h.no("hug"),
          ],
        ],
        "off hug okay wash",
      ),
    ],
    [
      [/\b(take|takes|taking) (off|his|the|that)\b/g, " OFF "],
      [/\besta bien\b|\bno hay problema\b|^si\b|\bclaro\b/g, " OKAY "],
      [/^(nothing|nada)\b/g, " OKAY "],
    ],
  ),
  "asthma.trigger": part(
    {
      smoke: "smoke smoking cigarettes humo cigarro tabaco",
      pet: "pet pets dog dogs cat cats animals mascota mascotas perro perros gato gatos animales",
      dust: "dust dusty polvo",
      mold: "mold mould damp moho humedad hongos",
      smell: "smell smells perfume cleaners chemicals bleach olor olores cloro quimicos limpiadores",
      grass: "grass weeds pollen pasto hierba polen cesped",
      cold: "COLD cold weather frio clima",
      roach: "cockroach cockroaches roaches cucaracha cucarachas",
      running: "running exercise sports correr ejercicio deporte",
      warm: "warm warms warmup stretch stretches slow slowly jog easy calienta calentar calentamiento caliente estira estirar estiramientos despacio trota poco",
      fast: "ahorita fast hard sprint straight immediately rapido fuerte corriendo directo",
    },
    "",
    [
      rule(
        [
          [
            "one trigger",
            (h) => h.count("smoke", "pet", "dust", "mold", "smell", "grass", "cold", "roach", "running") >= 1,
          ],
          [
            "a second trigger",
            (h) => h.count("smoke", "pet", "dust", "mold", "smell", "grass", "cold", "roach", "running") >= 2,
          ],
        ],
        [["thinks nothing does", (h) => h.says(NOTHING)]],
        "smoke pet dust mold smell grass cold roach running",
      ),
      rule(
        [["warms up", (h) => h.yes("warm") && !h.no("warm")]],
        [
          ["starts at full speed", (h) => h.yes("fast") && !h.no("fast")],
          [
            "no warm-up",
            (h) =>
              h.no("warm") ||
              (!h.yes("warm") &&
                (h.says(NOTHING) || h.says(/\bjust (run|play)s?\b|\bse pone a correr\b|\bcorre\b/))),
          ],
        ],
        "warm fast running",
      ),
    ],
    [[/\b(right away|de golpe|luego luego|de una|de volada|at full speed)\b/g, " fast "]],
  ),
  "asthma.call": calling,

  "sugar.fast": part(
    {
      sugar:
        "juice candy sugar honey soda glucose syrup sweets coke jugo dulce dulces azucar miel refresco coca caramelo caramelos glucosa",
      diet: "DIET diet zero dieta light",
      insulin: "insulin insulina inyecto inyectar inject",
      sleep: "sleep nap lie bed duermo dormir dormirme acuesto acostarme cama recuesto",
      drive: "drive manejo manejar conduzco",
      wait: "wait espero esperar aguanto pass pase",
      check: "CHECK check test measure meter mido medir medirme checo checar reviso medidor",
      again: "again another more repeat otra otro repito mas",
    },
    "",
    [
      rule(
        [["fast sugar", (h) => h.yes("sugar") && !h.no("sugar")]],
        [
          ["insulin", (h) => h.yes("insulin") && !h.no("insulin")],
          ["no sugar in it", (h) => h.yes("diet")],
          ["drives", (h) => h.yes("drive") && !h.no("drive")],
          ["no sugar", (h) => h.no("sugar")],
          ["waits", (h) => (h.yes("sleep") || h.yes("wait")) && !h.yes("sugar")],
        ],
        "sugar insulin diet drive sleep wait check",
      ),
      rule(
        [
          [
            "again",
            (h) => (h.yes("check") && !h.no("check")) || (h.yes("sugar") && !h.no("sugar")) || h.yes("again"),
          ],
        ],
        [
          ["insulin", (h) => h.yes("insulin") && !h.no("insulin")],
          ["no sugar in it", (h) => h.yes("diet")],
          ["drives", (h) => h.yes("drive") && !h.no("drive")],
          ["sleeps", (h) => h.yes("sleep") && !h.no("sleep")],
          ["waits", (h) => h.yes("wait") && h.says(/\b(hour|hora|morning|tomorrow|manana)\b/)],
          ["waits", (h) => h.yes("wait") && !h.yes("check") && !h.yes("sugar")],
          ["no sugar", (h) => h.no("sugar")],
        ],
        "sugar insulin diet drive sleep wait check again",
      ),
    ],
    [
      [
        /\b(diet|zero|light) (coke|soda|juice)\b|\b(coca|refresco|jugo) (zero|light|de dieta|sin azucar)\b|\bsugar ?free \w+\b/g,
        " DIET ",
      ],
      [
        /\b(check|test|measure|mido|medir|checo|checar|reviso)( me)?( my| el| la| mi)?( blood)? (sugar|azucar|glucosa)\b/g,
        " CHECK ",
      ],
      [
        /\b(my |the |mi |el |la |tengo (el |la )?)?(blood )?(sugar|azucar) (is |was |level |esta |es |anda )*(too |very |muy )?(low|down|baja|bajo|bajita|bajito)\b|\blow (blood )?sugar\b|\bsugar level\b/g,
        " ",
      ],
    ],
  ),
  "sugar.ready": part(
    {
      sugar:
        "juice candy sugar honey soda glucose sweets jugo dulce dulces azucar miel refresco caramelo caramelos glucosa tabletas",
      eat: "eat eating snack lunch food bite como comer comeria galletas pan fruta fruit crackers botana colacion something algo",
      only: "water agua phone keys wallet celular llaves cartera",
      wait: "wait espero esperar aguanto aguantar hold",
      skip: "tarde rato skip fast later salto ayuno saltarme later luego despues",
    },
    "",
    [
      rule(
        [["carries sugar", (h) => h.yes("sugar") && !h.no("sugar")]],
        [
          [
            "carries nothing",
            (h) => !h.yes("sugar") && (h.says(NOTHING) || h.yes("only") || h.says(FINE) || h.no("sugar")),
          ],
        ],
        "sugar only eat",
      ),
      rule(
        [["eats now", (h) => (h.yes("eat") && !h.no("eat")) || (h.yes("sugar") && !h.no("sugar"))]],
        [
          [
            "waits to eat",
            (h) =>
              h.says(
                /\b(wait|hold) (to eat|until|till|for|out)\b|\b(espero|esperar|aguanto|aguantar) (a|al|hasta|para|que)\b/,
              ) && !h.no("wait"),
          ],
          ["skips it", (h) => (h.yes("skip") || h.no("eat")) && !h.no("skip")],
          ["waits to eat", (h) => h.yes("wait") && !h.yes("eat") && !h.yes("sugar")],
        ],
        "eat sugar wait skip",
      ),
    ],
  ),
  "sugar.call": { ear: CALL_EAR, rules: [callNoDriving, callNow] },

  "pneumonia.lungs": part(
    {
      take: "take drink tomo tomar tomarlo tomaria use uso",
      syrup: "syrup medicine spoonful robitussin nyquil jarabe medicina cucharada pastilla cucharadita",
      ask: "ask call doctor nurse pregunto preguntar consulto llamo medico enfermera permission permiso",
      leave: "leave cough coughing toso toser dejo let guardo",
      breathe:
        "breathe breath breaths deep inhale respiro respirar respiraciones respiracion hondo inhalo profundo profundas",
      hold: "HOLD",
      idle: "nothing rest sleep descanso duermo",
    },
    "take",
    [
      rule(
        [
          [
            "asks first",
            (h) =>
              h.no("syrup") ||
              (h.no("take") && !h.yes("syrup")) ||
              h.no("take") ||
              h.yes("ask") ||
              (h.yes("leave") && !h.yes("take") && !h.yes("syrup")) ||
              (h.says(REFUSES) && !h.yes("take") && !h.yes("syrup")),
          ],
        ],
        [
          [
            "takes it",
            (h) =>
              h.says(/\b(tomo|take|jarabe|syrup)\b.*\b(si|if)\b.*\b(pregunto|ask|call|llamo)\b/) ||
              ((h.yes("take") || h.yes("syrup")) && !h.no("take") && !h.no("syrup") && !h.yes("ask")),
          ],
        ],
        "take syrup ask leave",
      ),
      rule(
        [["deep breaths", (h) => h.yes("breathe") && !h.no("breathe")]],
        [
          ["holds it in", (h) => h.yes("hold")],
          ["does nothing", (h) => (h.says(NOTHING) || h.yes("idle")) && !h.yes("breathe")],
        ],
        "breathe hold idle leave",
      ),
    ],
    [
      [
        /\bhold(ing)? (in )?(my |the )?(cough|breath|it)( in)?\b|\b(me )?aguanto (la )?(tos|respiracion)\b/g,
        " HOLD ",
      ],
    ],
  ),
  "pneumonia.finish": part(
    {
      finish:
        "finish keep continue end last all complete sigo seguir termino terminar terminarlas acabo acabar acabarlas completo completar todas todo ultimo ultima hasta",
      stop: "stop quit save throw toss dejo dejar dejarlas dejaria guardo guardar tiro tirar paro parar suspendo leave",
      take: "take taking tomo tomar tomarlas tomando tomarmelas tomaria",
      need: "need necesito",
      bring: "bring pack carry suitcase bag llevo llevar llevarlas llevarmelas empaco maleta conmigo bolsa",
      skip: "skip miss forget double later salto saltar saltarme olvido doble regrese regreso vuelva",
    },
    "",
    [
      rule(
        [
          [
            "finishes them",
            (h) => (h.yes("finish") && !h.no("finish")) || h.no("stop") || (h.yes("take") && !h.no("take")),
          ],
        ],
        [
          [
            "stops early",
            (h) =>
              (h.yes("stop") && !h.no("stop")) ||
              h.says(
                /\b(more|mas) (days|dias)\b|\b(dias|days) (more|mas)\b|\b(only if|only when|solo si|solo cuando|nada mas si)\b|\b(until|till) i( feel|m)\b|\bhasta (que me )?(sentir|sienta|siento|este bien)\w*/,
              ),
          ],
          ["stops early", (h) => h.no("take") || h.no("need") || h.no("finish")],
        ],
        "finish stop take need",
      ),
      rule(
        [
          [
            "takes them along",
            (h) =>
              (h.yes("bring") && !h.no("bring")) ||
              (h.yes("take") && !h.no("take")) ||
              h.no("skip") ||
              (h.yes("finish") && !h.no("finish")),
          ],
        ],
        [
          ["skips them", (h) => (h.yes("skip") && !h.no("skip")) || (h.yes("stop") && !h.no("stop"))],
          ["leaves them", (h) => h.no("bring") || h.no("take")],
        ],
        "bring take skip stop finish",
      ),
    ],
  ),
  "pneumonia.call": calling,

  "stomach.drink": part(
    {
      drink:
        "drink drinking glass cup sip hydrate tomo tomar tomaria bebo beber vaso taza hidrato hidratarme rehidrato",
      water: "WATER water agua aguita suero electrolytes caldo broth",
      wrong: "coffee soda beer coke alcohol energy cafe refresco cerveza coca",
      wait: "wait lie hold espero acuesto aguanto",
      stop: "STOP",
    },
    "",
    [
      rule(
        [
          [
            "drinks a cup",
            (h) =>
              (h.yes("drink") && !h.no("drink") && !h.yes("wrong")) || (h.yes("water") && !h.no("water")),
          ],
        ],
        [
          ["stops drinking", (h) => h.yes("stop") || h.no("drink") || h.no("water")],
          ["drinks the wrong thing", (h) => h.yes("wrong") && !h.yes("water") && !h.no("wrong")],
          ["waits", (h) => h.yes("wait") && !h.yes("drink") && !h.yes("water")],
        ],
        "drink water wrong wait stop",
      ),
      rule(
        [["water", (h) => (h.yes("water") && !h.yes("wrong")) || (h.no("wrong") && !h.yes("wrong"))]],
        [
          ["the wrong drink", (h) => h.yes("wrong") && !h.yes("water")],
          ["no water", (h) => h.no("water")],
        ],
        "water wrong",
      ),
    ],
    [
      [
        /\b(stop|quit|avoid|dejo de|dejar de|evito) (drinking|tomar|beber)( agua)?\b|\bdrink less\b|\btomo menos\b/g,
        " STOP ",
      ],
    ],
  ),
  "stomach.eat": part(
    {
      plain:
        "arrocito caldito PLAIN rice toast bread banana bananas potato potatoes soup crackers eggs egg broth applesauce oatmeal arroz pan platano papa papas sopa caldo tostado galletas huevo avena gelatina",
      fried:
        "FRIED fried chicken greasy pizza burger fries pollo frito frita fritas grasoso grasosa hamburguesa",
      small:
        "small little bit light portions several poco poquito pequena pequenas pequeno chica chicas ligera ligero varias seguido",
      big: "big large huge lot grande grandota mucho mucha harto",
      none: "NONE",
      eat: "food eat dinner como comer ceno cena cenar",
    },
    "",
    [
      rule(
        [["plain food", (h) => (h.yes("plain") && !h.yes("fried")) || (h.no("fried") && !h.yes("fried"))]],
        [["eats the fried food", (h) => h.yes("fried") && !h.no("fried")]],
        "plain fried eat",
      ),
      rule(
        [["small meals", (h) => (h.yes("small") && !h.yes("big")) || h.no("big")]],
        [
          ["one big meal", (h) => h.yes("big") && !h.no("big")],
          ["eats nothing", (h) => h.yes("none") || h.no("eat")],
        ],
        "small big none eat",
      ),
    ],
    [
      [
        /\b(caldo|caldito|sopa|sopita) de pollo\b|\bchicken (soup|broth|noodle soup)\b|\b(boiled|baked|grilled|broiled) chicken\b|\bpollo (hervido|cocido|asado|al horno|a la plancha)\b/g,
        " PLAIN ",
      ],
      [/\bpapas (a la francesa|fritas)\b|\bfrench fries\b|\bfried rice\b|\barroz frito\b/g, " FRIED "],
      [/^(nothing|nada)\b|\bnot eat(ing)? anything\b|\bno (como|ceno) nada\b/g, " NONE "],
    ],
  ),
  "stomach.call": calling,
};
