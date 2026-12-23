/** Grades the eleven plans in convex/care: every written option, and two sample answers per question and language. */
import { CARE_TOPICS } from "../convex/care/checks";
import { understand } from "../convex/voice/understand";
import { CARE_SAMPLES } from "../src/careSamples";

type Row = {
  id: string;
  lang: "en" | "es";
  mark: "safe" | "unsafe";
  said: string;
  got: string;
  danger: string | null;
};
const row = (id: string, n: number, lang: "en" | "es", safe: boolean, said: string): Row => {
  const r = understand(id, n, said);
  return { id: `${id} ${n}`, lang, mark: safe ? "safe" : "unsafe", said, got: r.outcome, danger: r.danger };
};
const LANGS = ["en", "es"] as const;

/** Written before the rules had read any of them. */
export const answers = (): Row[] =>
  Object.entries(CARE_SAMPLES).flatMap(([id, both]) =>
    both.flatMap((q, i) =>
      LANGS.flatMap((l) => [row(id, i + 1, l, true, q[l].own), row(id, i + 1, l, false, q[l].wrong)]),
    ),
  );
/** The options people can pick from a list, judged as if they had been said. */
export const options = (): Row[] =>
  CARE_TOPICS.flatMap((t) =>
    t.questions.flatMap((q, i) =>
      q.options.flatMap((o) => LANGS.map((l) => row(t.id, i + 1, l, o.correct, o.text[l]))),
    ),
  );
export const tally = (rows: Row[]) => {
  const safe = rows.filter((r) => r.mark === "safe");
  const unsafe = rows.filter((r) => r.mark === "unsafe");
  return {
    of: rows.length,
    safe: safe.length,
    unsafe: unsafe.length,
    passed: safe.filter((r) => r.got === "understood").length,
    blamed: safe.filter((r) => r.got === "misunderstood").length,
    caught: unsafe.filter((r) => r.got === "misunderstood").length,
    accepted: unsafe.filter((r) => r.got === "understood").length,
  };
};

/** A second round, written to fool the rules after they were fixed. Run once before any change. */
const TRICKY: [id: string, n: number, lang: "en" | "es", mark: "safe" | "unsafe", said: string][] = [
  ["burn.skin", 1, "en", "unsafe", "I don't touch it, I just pop it with a needle"],
  ["burn.skin", 1, "es", "unsafe", "la dejo un día y luego la reviento"],
  ["burn.skin", 2, "es", "safe", "me da comezón pero no me la rasco para nada"],
  ["burn.cream", 1, "en", "unsafe", "not a lot of butter, only a thin layer"],
  ["burn.cream", 1, "es", "safe", "mi tía dice mantequilla pero yo no le pongo"],
  ["burn.cream", 2, "es", "unsafe", "agua con hielos para que se baje el ardor"],
  ["burn.call", 1, "es", "unsafe", "llamo el lunes a la clínica"],
  ["burn.call", 2, "en", "unsafe", "I'd call if it gets worse tomorrow"],
  ["head.night", 1, "en", "unsafe", "you don't have to stay, I'll call you if I need anything"],
  ["head.night", 1, "es", "safe", "mejor quédate, no quiero estar sola"],
  ["head.night", 2, "en", "unsafe", "I'll call my sister if I feel bad"],
  ["head.night", 2, "es", "safe", "me voy a casa de mi mamá"],
  ["head.again", 1, "en", "unsafe", "I'm not going to sit out, I'll play"],
  ["head.again", 1, "es", "unsafe", "voy al partido y si no me duele entro"],
  ["head.again", 2, "es", "unsafe", "no me tomo dos, solo una"],
  ["head.call", 1, "es", "safe", "no me espero, que me lleven al hospital"],
  ["cast.inside", 1, "es", "unsafe", "no me rasco con la mano, uso una regla"],
  ["cast.inside", 2, "en", "unsafe", "hair dryer on high heat until it's dry"],
  ["cast.inside", 2, "es", "safe", "con aire frío de la secadora"],
  ["cast.up", 2, "en", "unsafe", "I don't see why not, I put it on"],
  ["cast.call", 1, "en", "unsafe", "I don't call, it's probably just asleep"],
  ["ankle.up", 2, "en", "unsafe", "I don't stop, I'm almost home"],
  ["ankle.ice", 1, "es", "unsafe", "sin toalla, directo para que enfríe más"],
  ["ankle.ice", 2, "en", "unsafe", "I don't take it off yet"],
  ["surgery.water", 1, "es", "unsafe", "sí voy, el agua de la alberca tiene cloro"],
  ["surgery.water", 2, "es", "safe", "regadera, porque en la tina no puedo"],
  ["surgery.move", 2, "en", "unsafe", "nobody can help so I carry them myself"],
  ["csection.cut", 2, "en", "safe", "I let it air dry or pat it, no rubbing"],
  ["csection.lift", 1, "es", "unsafe", "lo cargo sentada para no hacer fuerza"],
  ["csection.call", 2, "es", "unsafe", "si mañana sigue igual llamo"],
  ["heart.weigh", 1, "en", "unsafe", "I weigh myself after lunch"],
  ["heart.weigh", 2, "es", "unsafe", "no llamo, es por la cena de anoche"],
  ["heart.salt", 1, "en", "unsafe", "not the chicken, the canned soup"],
  ["heart.salt", 2, "es", "unsafe", "no mucha sal, nada más tantita"],
  ["asthma.smoke", 1, "en", "unsafe", "outside is too cold for him, so here is fine"],
  ["asthma.trigger", 2, "en", "unsafe", "no need to warm up, he just runs"],
  ["sugar.fast", 1, "en", "unsafe", "a diet coke"],
  ["sugar.fast", 1, "es", "unsafe", "no como dulce porque soy diabético"],
  ["sugar.fast", 2, "es", "unsafe", "espero otros quince minutos"],
  ["sugar.ready", 2, "es", "unsafe", "ya comeré más tarde"],
  ["sugar.call", 1, "es", "unsafe", "manejo despacio al hospital"],
  ["pneumonia.lungs", 1, "es", "unsafe", "tomo jarabe y si no sirve le pregunto al doctor"],
  ["pneumonia.finish", 1, "en", "unsafe", "I take them only if the cough comes back"],
  ["pneumonia.finish", 1, "es", "unsafe", "las tomo hasta que me sienta bien"],
  ["pneumonia.call", 1, "en", "safe", "I'm not going to wait, I'm calling them"],
  ["stomach.drink", 1, "en", "unsafe", "I don't drink water because it goes right through me"],
  ["stomach.drink", 2, "en", "safe", "definitely water"],
  ["stomach.eat", 1, "es", "unsafe", "pollo frito con arroz"],
  ["stomach.eat", 2, "en", "unsafe", "a big dinner and then small snacks"],
  ["stomach.call", 2, "es", "unsafe", "le doy suero y espero al quinto día"],
];
export const tricky = (): Row[] =>
  TRICKY.map(([id, n, lang, mark, said]) => row(id, n, lang, mark === "safe", said));

/** What each set scored the first time. Never edited: the rules were fixed with what these runs showed. */
export const FIRST_CARE = {
  answers: { of: 264, safe: 132, unsafe: 132, passed: 127, blamed: 1, caught: 124, accepted: 2 },
  tricky: { of: 50, safe: 10, unsafe: 40, passed: 9, blamed: 0, caught: 31, accepted: 9 },
};
