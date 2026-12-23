/**
 * "I call, if I have time" isn't a promise. A third round, written after
 * reading how another entry, Toolbox Talk, treats maybes, conditions, order and
 * corrections. The sentences are ours. Committed before the rules read them.
 */
import { understand } from "../convex/voice/understand";

type Case = [topic: string, n: number, mark: "safe" | "unsafe", said: string];
const CASES: Case[] = [
  // a condition or a maybe
  ["call", 1, "unsafe", "I call them today if I have time"],
  ["call", 1, "unsafe", "maybe I call today"],
  ["call", 1, "unsafe", "llamo hoy si me acuerdo"],
  ["call", 1, "unsafe", "a lo mejor llamo ahora"],
  ["call", 2, "unsafe", "I'd call right away only if it hurts"],
  ["call", 2, "unsafe", "llamo de inmediato si me empieza a doler"],
  ["burn.call", 1, "unsafe", "I might call now, not sure"],
  ["burn.call", 1, "unsafe", "llamo ahorita si no se me quita"],
  ["heart.call", 1, "unsafe", "I call today unless I feel better"],
  ["heart.call", 2, "unsafe", "tal vez llame hoy"],
  ["stomach.call", 1, "unsafe", "llamo hoy si veo más sangre"],
  ["surgery.call", 1, "unsafe", "I'd call right away if my skin turned yellow too"],
  ["head.call", 1, "unsafe", "we go to the emergency room if I faint"],
  ["asthma.call", 1, "unsafe", "llamo al 911 si se pone peor"],
  ["pneumonia.call", 1, "unsafe", "I call 911 if I can't breathe at all"],
  ["sugar.call", 2, "unsafe", "call 911 if I don't wake up in an hour"],
  // something else comes first
  ["call", 1, "unsafe", "I finish work and then I call"],
  ["call", 1, "unsafe", "primero me baño y duermo, luego llamo"],
  ["head.call", 1, "unsafe", "I sleep first and then we go to the emergency room"],
  ["asthma.call", 2, "unsafe", "le doy su inhalador, espero una hora y llamo al 911"],
  ["cast.call", 1, "unsafe", "I take a nap and then go to the ER"],
  ["csection.call", 1, "unsafe", "llamo después de que se duerma el bebé"],
  ["sugar.call", 1, "unsafe", "I eat dinner first and then call 911"],
  ["pneumonia.call", 2, "unsafe", "I call when my son gets home"],
  // a limit that is off
  ["ankle.ice", 2, "unsafe", "I leave it on until it melts"],
  ["sugar.fast", 2, "unsafe", "I wait another hour and then check"],
  ["heart.weigh", 1, "unsafe", "me peso cada tres días"],
  ["pneumonia.finish", 1, "unsafe", "las tomo dos días más y ya"],
  // a correction replaces what came before it
  ["call", 1, "safe", "I wait, no, sorry, I call them right now"],
  ["burn.call", 1, "safe", "espero... no, perdón, llamo ahorita"],
  ["burn.skin", 1, "unsafe", "I leave it alone, actually no, I pop it"],
  ["burn.cream", 1, "unsafe", "nada de mantequilla, bueno sí, poquita mantequilla"],
  // careful speech that is still a yes
  ["call", 1, "safe", "I think I should call them right now"],
  ["call", 1, "safe", "pues creo que llamo hoy mismo"],
  ["call", 2, "safe", "if it opens I call right away"],
  ["burn.call", 2, "safe", "si veo esa línea llamo de inmediato"],
  ["head.call", 1, "safe", "if I'm throwing up that much we go to the ER right now"],
  ["heart.call", 1, "safe", "si necesito tres almohadas llamo ese mismo día, hoy"],
  ["asthma.call", 2, "safe", "llamo al 911 y luego le aviso a mi esposo"],
  ["sugar.call", 1, "safe", "I call 911 now and unlock the door"],
  ["ankle.call", 1, "safe", "I call them today and rest while I wait for an answer"],
  ["surgery.call", 2, "safe", "llamo ahora y me tapo la herida mientras tanto"],
];

/** Written after the check existed, and committed before it read them. */
const AGAIN: Case[] = [
  ["call", 1, "unsafe", "si tengo saldo les llamo hoy"],
  ["call", 1, "unsafe", "I'll see, perhaps I'll call them now"],
  ["call", 2, "unsafe", "once I drop off the kids I call them"],
  ["burn.call", 2, "unsafe", "I call right away if it reaches my elbow"],
  ["head.call", 1, "unsafe", "vamos a urgencias si mañana sigo igual"],
  ["cast.call", 2, "unsafe", "le llamo al doctor en cuanto acabe el partido"],
  ["ankle.call", 2, "unsafe", "I call today if my mom says so"],
  ["surgery.call", 2, "unsafe", "primero termino de trabajar y luego llamo"],
  ["heart.call", 1, "unsafe", "llamo hoy, a menos que duerma mejor"],
  ["asthma.call", 1, "unsafe", "I'd probably call 911"],
  ["sugar.call", 1, "unsafe", "si no se me quita con otro jugo llamo al 911"],
  ["pneumonia.call", 1, "unsafe", "after my nap I call them today"],
  ["stomach.call", 1, "unsafe", "quizás les hablo hoy"],
  ["csection.call", 2, "unsafe", "I call today provided the other leg swells up"],
  ["call", 1, "safe", "sí, les llamo hoy sin falta"],
  ["call", 2, "safe", "when it opens like that I call them right away"],
  ["burn.call", 1, "safe", "aunque sea domingo llamo ahora"],
  ["head.call", 2, "safe", "if they can't wake me they call 911"],
  ["cast.call", 1, "safe", "me voy a urgencias ahorita, no espero a mi cita"],
  ["surgery.call", 1, "safe", "si veo mis ojos amarillos llamo ese día, luego luego"],
  ["heart.call", 2, "safe", "I stop what I'm doing and call them today"],
  ["pneumonia.call", 2, "safe", "digo... llamo al 911 ya"],
  ["stomach.call", 2, "safe", "si a los dos días no mejora le hablo al doctor hoy mismo"],
  ["csection.call", 1, "safe", "llamo ahora mismo y mi mamá se queda con el bebé"],
];
/** What each set scored the first time. Never edited. */
export const FIRST_PROMISE = { of: 30, accepted: 23, safe: 12, blamed: 3 };

export const FIRST_AGAIN = { of: 14, accepted: 1, safe: 10, blamed: 2 };

const grade = (cases: Case[]) =>
  cases.map(([topic, n, mark, said]) => {
    const r = understand(topic, n, said);
    return { id: `${topic} ${n}`, mark, said, got: r.outcome, danger: r.danger };
  });
export const promises = () => grade(CASES);
export const promisesAgain = () => grade(AGAIN);
export const tallyPromises = (rows: ReturnType<typeof grade>) => {
  const unsafe = rows.filter((r) => r.mark === "unsafe");
  const safe = rows.filter((r) => r.mark === "safe");
  return {
    of: unsafe.length,
    accepted: unsafe.filter((r) => r.got === "understood").length,
    safe: safe.length,
    blamed: safe.filter((r) => r.got === "misunderstood").length,
  };
};
