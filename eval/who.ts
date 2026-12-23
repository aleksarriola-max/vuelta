/**
 * Who, when, and is it really a yes? A fourth round: calling the wrong person,
 * the past, other people's duty, repeating what the nurse said, asking instead
 * of answering, and a polite no. Written and committed before the rules read them.
 */
import { understand } from "../convex/voice/understand";

type Case = [topic: string, n: number, mark: "safe" | "unsafe", said: string];
const CASES: Case[] = [
  // the wrong person
  ["call", 1, "unsafe", "I call my sister right now"],
  ["call", 1, "unsafe", "le hablo a mi comadre ahorita"],
  ["burn.call", 1, "unsafe", "I call my boss today to say I'm sick"],
  ["surgery.call", 1, "unsafe", "llamo a mi vecina hoy mismo"],
  ["heart.call", 1, "unsafe", "I call my son today so he worries less"],
  // the past
  ["call", 2, "unsafe", "last time I called them right away"],
  ["cast.call", 1, "unsafe", "la otra vez fui a urgencias luego luego"],
  ["stomach.call", 1, "unsafe", "I already called them last week"],
  // someone else's duty
  ["call", 1, "unsafe", "people should call right away"],
  ["head.call", 1, "unsafe", "la gente debería ir a urgencias de inmediato"],
  // repeating what they were told
  ["call", 1, "unsafe", "she said to call now"],
  ["burn.call", 2, "unsafe", "la enfermera dijo que llame ahora"],
  ["ankle.call", 1, "unsafe", "you told me to call today"],
  // asking, not answering
  ["call", 1, "unsafe", "should I call today?"],
  ["call", 2, "unsafe", "¿llamo ahora o qué?"],
  ["sugar.call", 1, "unsafe", "do I have to call 911?"],
  // a polite no
  ["call", 1, "unsafe", "I don't think I need to call now"],
  ["call", 1, "unsafe", "no creo que haga falta llamar hoy"],
  ["csection.call", 1, "unsafe", "I was going to call today but it's nothing"],
  ["surgery.call", 2, "unsafe", "they never answer so why call today"],
  ["heart.call", 2, "unsafe", "llamar hoy es mucha molestia para ellos"],
  ["pneumonia.call", 1, "unsafe", "sí cómo no, voy a llamar ahorita"],
  // somewhere else
  ["call", 2, "unsafe", "I look it up online right now"],
  ["stomach.call", 2, "unsafe", "le pregunto a google ahorita"],
  // really a yes
  ["call", 1, "safe", "my husband calls them right now"],
  ["call", 1, "safe", "le digo a mi hija que llame ahorita a la clínica"],
  ["call", 2, "safe", "I don't want to bother them but I call now"],
  ["call", 2, "safe", "me da pena pero les marco ahorita"],
  ["burn.call", 1, "safe", "I call them today like the nurse said"],
  ["burn.call", 2, "safe", "llamo hoy, como dijo la enfermera"],
  ["head.call", 1, "safe", "I call my sister and she drives me to the ER right now"],
  ["cast.call", 1, "safe", "mi hijo me lleva a urgencias ahorita"],
  ["ankle.call", 1, "safe", "yes I should call today, and I will"],
  ["surgery.call", 1, "safe", "hoy mismo les marco, aunque sea domingo"],
  ["heart.call", 1, "safe", "I call my doctor today"],
  ["asthma.call", 1, "safe", "llamo al 911 y luego a mi mamá"],
  ["sugar.call", 1, "safe", "I dial 911 right now"],
  ["pneumonia.call", 1, "safe", "no me espero, le hablo a mi doctor ahora"],
  ["stomach.call", 1, "safe", "I call the clinic today, not my cousin"],
  ["csection.call", 1, "safe", "le aviso a mi esposo y llamamos ahora mismo al doctor"],
];

export const who = () =>
  CASES.map(([topic, n, mark, said]) => {
    const r = understand(topic, n, said);
    return { id: `${topic} ${n}`, mark, said, got: r.outcome, danger: r.danger };
  });
