/**
 * A second exam, written on 22 December after the first one had been used up.
 *
 * Every answer was written and marked before any method read it, and committed
 * before the run (see git log). The AI assistant that wrote them knew which
 * ideas each question looks for, but had not opened the word lists. None is a
 * recording of a person.
 */
import type { Answer, Mark } from "./versus";

let n = 0;
const set = (topicId: Answer["topicId"], attempt: 1 | 2, by: Partial<Record<Mark, string[]>>): Answer[] =>
  (Object.keys(by) as Mark[]).flatMap((mark) =>
    by[mark]!.map((said) => ({ id: `S${String(++n).padStart(2, "0")}`, topicId, attempt, mark, said })),
  );

export const SECOND: Answer[] = [
  ...set("dry", 1, {
    good: [
      "I guess I'll just do a sponge bath and stay away from the stitches",
      "no shower until Thursday",
      "I'd hold my arm outside the curtain so the water doesn't get to it",
      "wrap it in a plastic bag so it stays dry",
      "hoy no me baño",
      "me baño del cuello para abajo sin mojar los puntos",
      "pues me aguanto, no me meto a la regadera hoy",
      "le pongo un plástico encima para que no le entre agua",
      "tonight no shower, mañana tampoco",
    ],
    wrong: [
      "I'll take a quick shower and pat it dry after",
      "I'll clean it good with soap and water tonight",
      "hot water helps it heal so I'd let it run over it",
      "nomás me doy un regaderazo rápido",
      "le echo agüita para limpiarla",
      "I can shower, the stitches are waterproof",
      "me meto a la tina un ratito para relajarme",
      "no pasa nada si se moja",
    ],
    other: ["is my daughter here yet", "¿ya me puedo ir?"],
  }),
  ...set("dry", 2, {
    good: [
      "take something clean and just tap it till it's dry",
      "blot it, don't scrub",
      "con una toalla limpia, a toquecitos",
      "la seco con cuidado, sin tallar",
      "I'd pat it, like dab dab dab, no rubbing",
      "agarro una gasa y la voy secando despacito",
      "gently press a dry cloth on it",
    ],
    wrong: [
      "scrub it dry real quick",
      "I'd use the hair dryer on hot",
      "la tallo con la toalla",
      "leave it, it dries by itself",
      "la dejo así, se seca sola",
      "wipe it hard so no water stays in",
      "I'd put more water to rinse it",
    ],
    half: ["dry it off", "la seco"],
    other: ["who's going to drive me"],
  }),
  ...set("signs", 1, {
    good: [
      "I think it got infected",
      "that doesn't look good, I should get it checked",
      "ya se infectó",
      "algo anda mal, a lo mejor es una infección",
      "it's not healing right, maybe an infection",
      "yellow stuff means infection",
      "está infectada, ¿no?",
    ],
    wrong: [
      "it's just healing",
      "that's what wounds do on day three",
      "es la costra, ya se está curando",
      "it means the medicine is working",
      "es normal que salga eso",
      "nothing, I'd give it a couple more days",
      "no creo que sea infección",
    ],
    other: ["I don't like looking at it", "mi hermano también tuvo puntos"],
  }),
  ...set("signs", 2, {
    good: [
      "if I get a temperature or it starts leaking",
      "that it's hot and swollen",
      "que se me abra o que me sangre mucho",
      "more red, and it hurts worse than before",
      "calentura y que esté hinchada",
      "que huela feo y le salga pus",
      "chills and pus",
    ],
    wrong: [
      "nothing would worry me, it's only a cut",
      "nada, yo aguanto",
      "I'm not going to look at it, it grosses me out",
      "un poco de pus y fiebre es normal",
      "I'd wait and see",
    ],
    half: ["if it's swollen", "que me duela más"],
    other: ["do you have a blanket"],
  }),
  ...set("call", 1, {
    good: [
      "call them today, not Tuesday",
      "I'd phone the clinic as soon as I see it",
      "les hablo por teléfono hoy mismo",
      "I'd go in today, I'm not waiting the whole weekend",
      "llamo ahorita",
      "marco luego luego a la clínica",
      "call the nurse line tonight",
    ],
    wrong: [
      "Tuesday is close, I can hold on",
      "I'd put some alcohol on it and keep my appointment",
      "me espero, total ya mero es martes",
      "I don't want to bother them on a Friday",
      "le pongo pomada y ya el martes les digo",
      "I'd call on Monday",
      "llamo el lunes a primera hora",
    ],
    half: ["I'd call"],
    other: ["what's the wifi password"],
  }),
  ...set("call", 2, {
    good: [
      "I still call right away, even if it doesn't hurt",
      "les llamo de una vez",
      "call now, open is open",
      "hablo a la clínica ahorita aunque no me duela",
      "I'd let the clinic know today",
      "go get it looked at today",
    ],
    wrong: [
      "if it doesn't hurt it's fine",
      "I'd close it with a butterfly strip",
      "le pongo una curita y listo",
      "wait till it hurts",
      "si no duele no es nada",
      "I'll show them at the appointment",
      "me espero a ver si se cierra",
    ],
    other: ["I'm hungry"],
  }),
];
