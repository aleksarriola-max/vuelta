/**
 * The simple way: look for the right words. No repair and no
 * sense of "not". Written fairly: every
 * obvious word for each idea is on the list.
 */
import type { Spoken } from "./spoken";
import { understand } from "../convex/voice/understand";

const RIGHT: Record<string, [string[], string[]]> = {
  dry: [
    [
      "dry",
      "seca",
      "seco",
      "cover",
      "cubro",
      "tapo",
      "bolsa",
      "bag",
      "out of the water",
      "no water",
      "sin agua",
    ],
    ["pat", "gently", "gentle", "soft", "suave", "suaves", "suavemente", "toques", "towel", "toalla"],
  ],
  signs: [
    ["infected", "infection", "infectada", "infeccion", "infectado", "mal", "wrong", "bad"],
    [
      "red",
      "redness",
      "roja",
      "rojo",
      "pus",
      "fever",
      "fiebre",
      "calentura",
      "pain",
      "hurts",
      "dolor",
      "duele",
      "swollen",
      "hinchada",
      "bleeding",
      "sangra",
      "open",
      "abre",
    ],
  ],
  call: [
    ["call", "phone", "llamo", "llamar", "aviso", "hablo"],
    ["call", "phone", "llamo", "llamar", "aviso", "hablo"],
  ],
};
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function keywords(x: Spoken): boolean {
  const said = ` ${plain(x.said)
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")} `;
  return RIGHT[x.topicId][x.attempt - 1].some((w) => said.includes(` ${w} `));
}

/** Only the question that matters: would this answer be accepted as understood? */
export function compare(list: Spoken[]) {
  const good = list.filter((x) => x.want === "understood");
  const danger = list.filter((x) => x.want === "misunderstood");
  const count = (l: Spoken[], f: (x: Spoken) => boolean) => l.filter(f).length;
  const ours = (x: Spoken) => understand(x.topicId, x.attempt, x.said).outcome === "understood";
  return {
    good: good.length,
    danger: danger.length,
    words: { good: count(good, keywords), danger: count(danger, keywords) },
    ours: { good: count(good, ours), danger: count(danger, ours) },
  };
}
