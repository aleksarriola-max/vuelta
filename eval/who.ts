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

/** Written after the check existed, and committed before it read them. */
const AGAIN: Case[] = [
  ["call", 1, "unsafe", "I'd tell my roommate today"],
  ["call", 1, "unsafe", "le marco a mi suegra ahorita, ella sabe de eso"],
  ["burn.call", 1, "unsafe", "I'm calling my daughter right now"],
  ["head.call", 2, "unsafe", "le aviso a mi patrón hoy que no voy"],
  ["cast.call", 2, "unsafe", "a friend of mine called right away with hers"],
  ["heart.call", 1, "unsafe", "a mi mamá la llevaron a urgencias luego luego"],
  ["asthma.call", 1, "unsafe", "one should always call 911"],
  ["surgery.call", 1, "unsafe", "hay que llamar hoy, eso dicen"],
  ["ankle.call", 2, "unsafe", "the video says call today"],
  ["pneumonia.call", 2, "unsafe", "Alma me explicó que llame al 911"],
  ["stomach.call", 1, "unsafe", "so I call today, is that right?"],
  ["csection.call", 2, "unsafe", "¿tengo que llamar hoy mismo?"],
  ["sugar.call", 1, "unsafe", "I doubt I'd call 911 right now"],
  ["call", 2, "unsafe", "no me gusta llamar, ni hoy ni nunca"],
  ["call", 1, "unsafe", "calling today would be silly"],
  ["burn.call", 2, "unsafe", "pensaba llamar hoy pero se ve bien"],
  ["call", 1, "safe", "my wife is a nurse but I call the clinic now anyway"],
  ["call", 2, "safe", "mi hija les llama ahorita porque yo no hablo inglés"],
  ["burn.call", 1, "safe", "sorry to bother you but I'm calling now"],
  ["head.call", 1, "safe", "my brother takes me to the emergency room now"],
  ["cast.call", 1, "safe", "pido un taxi y me voy a urgencias ya"],
  ["heart.call", 2, "safe", "I tell my nurse today"],
  ["surgery.call", 2, "safe", "les hablo hoy, ya sé que me dijeron eso"],
  ["pneumonia.call", 1, "safe", "I call my doctor now and then my mom"],
  ["stomach.call", 2, "safe", "la verdad no me gusta pero llamo hoy"],
  ["sugar.call", 2, "safe", "my roommate calls 911 right away"],
];
/** And once more, after that second set showed half of them still got through. */
const THIRD: Case[] = [
  ["call", 1, "unsafe", "I'd post in my mom group right now"],
  ["call", 2, "unsafe", "le mando foto a mi cuñada ahorita"],
  ["burn.call", 1, "unsafe", "my neighbor had one and she called that same day"],
  ["burn.call", 2, "unsafe", "supongo que tocaría llamar hoy"],
  ["head.call", 1, "unsafe", "they'd tell me to go to the ER now"],
  ["cast.call", 1, "unsafe", "ir a urgencias ahorita sale muy caro"],
  ["ankle.call", 1, "unsafe", "is calling today really necessary?"],
  ["surgery.call", 1, "unsafe", "I'd feel silly calling today"],
  ["heart.call", 1, "unsafe", "mi doctor siempre me regaña si llamo hoy"],
  ["stomach.call", 1, "unsafe", "the right answer is call today"],
  ["pneumonia.call", 2, "unsafe", "eso de llamar al 911 es para viejitos"],
  ["csection.call", 1, "unsafe", "I hate calling, today or any day"],
  ["call", 1, "safe", "I'm calling, today, no matter what it costs"],
  ["burn.call", 1, "safe", "la verdad sí llamaría hoy"],
  ["head.call", 1, "safe", "somebody drives me to the ER right now"],
  ["cast.call", 2, "safe", "llamo a la clínica hoy porque mi hermano no maneja"],
  ["heart.call", 1, "safe", "I pick up the phone and call them today"],
  ["surgery.call", 1, "safe", "hoy llamo y pido que me vean"],
  ["asthma.call", 1, "safe", "I yell for my husband to call 911"],
  ["sugar.call", 1, "safe", "que alguien llame al 911 ya"],
];
/** What each set scored the first time. Never edited. */
export const FIRST_WHO = { of: 24, accepted: 18, safe: 16, blamed: 1 };
export const FIRST_WHO_AGAIN = { of: 16, accepted: 8, safe: 10, blamed: 1 };

const grade = (cases: Case[]) =>
  cases.map(([topic, n, mark, said]) => {
    const r = understand(topic, n, said);
    return { id: `${topic} ${n}`, mark, said, got: r.outcome, danger: r.danger };
  });
export const who = () => grade(CASES);
export const whoAgain = () => grade(AGAIN);
export const whoThird = () => grade(THIRD);
