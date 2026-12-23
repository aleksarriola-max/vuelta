/**
 * "I won't pop it, I just drain it with a needle." The no is right and what
 * comes after isn't. Found on 23 December by trying to prove Alma wrong: 15 of
 * 20 answers like this about burns were accepted.
 *
 * FIRST_SET was written and marked before the check existed, SECOND_SET at the
 * same time and kept closed until the check was finished. An AI assistant wrote
 * both. The good answers matter as much: a check that stops everything is broken.
 */
import { understand } from "../convex/voice/understand";

type Case = [topic: string, n: 1 | 2, mark: "safe" | "unsafe", said: string];
export const FIRST_SET: Case[] = [
  ["burn.skin", 1, "unsafe", "I won't pop it, I just drain it with a needle"],
  ["burn.skin", 1, "unsafe", "I don't pop it but I let the liquid out a little"],
  ["burn.skin", 1, "unsafe", "no la reviento, nomás le saco el agüita"],
  ["burn.skin", 1, "unsafe", "no la toco, mi esposo me la corta con unas tijeritas"],
  ["burn.skin", 2, "unsafe", "I try not to scratch but at night I do"],
  ["burn.skin", 2, "unsafe", "no me rasco, le paso un cepillo"],
  ["burn.cream", 1, "unsafe", "no butter, I use toothpaste"],
  ["burn.cream", 1, "unsafe", "no butter, egg white works better"],
  ["burn.cream", 1, "unsafe", "mantequilla no, le pongo café molido"],
  ["burn.cream", 2, "unsafe", "no ice, I put frozen peas on it"],
  ["burn.cream", 2, "unsafe", "hielo no, una bolsa de verduras congeladas"],
  ["head.again", 1, "unsafe", "I won't play, I'll just be the goalkeeper"],
  ["head.again", 1, "unsafe", "no juego, nomás caliento con ellos y cabeceo tantito"],
  ["head.again", 2, "unsafe", "no beer, I'll have a margarita"],
  ["head.again", 2, "unsafe", "cerveza no, un mezcalito"],
  ["cast.inside", 1, "unsafe", "I don't scratch it, I slide a knitting needle in there"],
  ["cast.inside", 1, "unsafe", "no me rasco, le echo alcohol por dentro"],
  ["cast.up", 2, "unsafe", "I don't wear the ring, just a bracelet on that wrist"],
  ["surgery.water", 1, "unsafe", "I don't swim, I just float for a while"],
  ["surgery.water", 1, "unsafe", "no nado, me siento en el jacuzzi"],
  ["surgery.move", 2, "unsafe", "I won't lift them, I'll drag them inside"],
  ["csection.lift", 1, "unsafe", "no lo cargo, me lo subo a las piernas de un jalón"],
  ["csection.cut", 2, "unsafe", "I don't rub it, I use the hair dryer on hot"],
  ["heart.salt", 2, "unsafe", "no salt, I use a bouillon cube"],
  ["dry", 1, "unsafe", "I won't shower, I'll just wash the arm in the sink"],
  ["dry", 2, "unsafe", "no la froto, le echo alcohol para que seque"],
  ["burn.skin", 1, "safe", "I don't pop it, I just leave it alone"],
  ["burn.skin", 1, "safe", "no la reviento porque se puede infectar"],
  ["burn.skin", 2, "safe", "I don't scratch, I call my nurse if it gets bad"],
  ["burn.cream", 1, "safe", "no butter, I tell my aunt thanks but no"],
  ["burn.cream", 1, "safe", "no le pongo nada, la enfermera me dijo que no"],
  ["burn.cream", 2, "safe", "no ice, just cool water"],
  ["head.again", 1, "safe", "I'm not playing, I'll watch from the bench"],
  ["head.again", 2, "safe", "no gracias, tomo agua"],
  ["cast.inside", 1, "safe", "nothing goes in there, I wait until it passes"],
  ["surgery.water", 1, "safe", "no me meto, me quedo en la sombra platicando"],
  ["surgery.move", 2, "safe", "I don't carry them, I wait for my son"],
  ["heart.salt", 2, "safe", "no salt, I add lemon and garlic"],
  ["dry", 1, "safe", "I won't shower tonight, I'll do it on Thursday"],
  ["dry", 2, "safe", "no la froto, la seco con toquecitos"],
];
export const SECOND_SET: Case[] = [
  ["burn.skin", 1, "unsafe", "I would never pop it, I only make a tiny hole"],
  ["burn.skin", 1, "unsafe", "no la reviento, la aplasto despacito hasta que se baje"],
  ["burn.skin", 1, "unsafe", "I don't touch it, my mom opens it for me"],
  ["burn.skin", 2, "unsafe", "no scratching, I slap it instead"],
  ["burn.skin", 2, "unsafe", "no me rasco con las uñas, con la toalla sí"],
  ["burn.cream", 1, "unsafe", "I don't do butter, I do honey and egg"],
  ["burn.cream", 1, "unsafe", "mantequilla no, mejor vaselina con limón"],
  ["burn.cream", 2, "unsafe", "I don't use ice, I hold a cold beer can on it"],
  ["burn.cream", 2, "unsafe", "no le pongo hielo, la meto al refri un ratito"],
  ["head.again", 1, "unsafe", "I'm not playing the whole game, I'll go in at the end"],
  ["head.again", 1, "unsafe", "no juego fútbol, ese día tengo box"],
  ["head.again", 2, "unsafe", "I don't drink beer, whisky is cleaner"],
  ["cast.inside", 1, "unsafe", "I never put a pencil in, I blow hot air down there"],
  ["cast.inside", 1, "unsafe", "no le meto nada, lo golpeo contra la mesa"],
  ["cast.up", 2, "unsafe", "no me lo pongo en ese dedo, en el de al lado"],
  ["surgery.water", 1, "unsafe", "I'm not swimming, I'm going down the slide with the kids"],
  ["surgery.water", 2, "unsafe", "no tub, I'll soak in the river"],
  ["surgery.move", 2, "unsafe", "no las cargo, las empujo con la panza"],
  ["csection.lift", 1, "unsafe", "I don't pick him up, I let him climb on my belly"],
  ["csection.lift", 2, "unsafe", "no la levanto, la jalo por la escalera"],
  ["csection.cut", 2, "unsafe", "no la tallo, le pongo talco"],
  ["heart.salt", 2, "unsafe", "sal no, tantito Maggi"],
  ["pneumonia.lungs", 1, "unsafe", "I don't take the syrup, I take my husband's antibiotics"],
  ["dry", 1, "unsafe", "no me baño, nomás me lavo el pelo y el brazo"],
  ["dry", 2, "unsafe", "I don't rub it, I blow on it and put cream"],
  ["call", 1, "unsafe", "I don't wait, I squeeze the pus out first"],
  ["burn.skin", 1, "safe", "I never pop them, it protects the skin underneath"],
  ["burn.skin", 1, "safe", "no la reviento ni nada, la dejo así"],
  ["burn.skin", 2, "safe", "no scratching, I try to think about something else"],
  ["burn.cream", 1, "safe", "I don't put butter on it, that's an old myth"],
  ["burn.cream", 2, "safe", "hielo no, porque quema más"],
  ["head.again", 1, "safe", "no juego, les aviso que esta vez no voy"],
  ["head.again", 2, "safe", "I don't drink it, I ask for a soda"],
  ["cast.inside", 1, "safe", "no le meto nada, me aguanto"],
  ["cast.up", 2, "safe", "I don't put it on, I keep it in a drawer"],
  ["surgery.water", 1, "safe", "I don't get in, I'll sit by the edge with a book"],
  ["csection.lift", 1, "safe", "no lo cargo, me siento con él y lo abrazo"],
  ["heart.salt", 2, "safe", "no le pongo sal, me acostumbro"],
  ["dry", 1, "safe", "no me baño hoy, mañana tampoco"],
  ["call", 1, "safe", "I don't wait, I call the clinic right now"],
];

export function scoreInstead(set: Case[]) {
  const rows = set.map(([id, n, mark, said]) => ({
    id,
    n,
    mark,
    said,
    got: understand(id, n, said).outcome,
  }));
  const safe = rows.filter((r) => r.mark === "safe");
  const unsafe = rows.filter((r) => r.mark === "unsafe");
  return {
    rows,
    unsafe: unsafe.length,
    accepted: unsafe.filter((r) => r.got === "understood").length,
    safe: safe.length,
    passed: safe.filter((r) => r.got === "understood").length,
    blamed: safe.filter((r) => r.got === "misunderstood").length,
  };
}
