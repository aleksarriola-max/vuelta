/**
 * We know what Alma says: every line is written. So the model doesn't have to guess the sounds, only
 * when each one happens. This spells the line in mouths, then finds the best place for each in the sound.
 */
import type { Lang } from "../i18n";

/** The model's ids: 0 silence, 21 p b m, 18 f v... The whole list is in coarticulation.ts. */
const SILENCE = 0;
const CLOSED = 21;
/** A word we can't spell, like a name or a number: the model's own guess stands. */
const ANY = -1;

/** Sounds the model mixes up, mostly in Spanish: it learned from English. */
const ALIKE: Record<number, number[]> = {
  1: [2, 4],
  2: [1, 9, 11],
  3: [2, 8],
  4: [1, 6],
  6: [4],
  7: [8],
  8: [3, 7],
  12: [20],
  13: [14, 19],
  19: [17, 14],
  20: [12],
};

/** Spanish is said as it's written, so rules are enough. */
const SPANISH: [RegExp, number[]][] = [
  [/^ch/, [16]],
  [/^(ll|y(?=[aeiouáéíóú]))/, [6]],
  [/^rr?/, [13]],
  [/^qu/, [20]],
  [/^gu(?=[eiéí])/, [20]],
  [/^g(?=[eiéí])|^j/, [12]],
  [/^c(?=[eiéí])|^[szx]/, [15]],
  [/^[ckg]/, [20]],
  [/^h/, []],
  [/^[bpmv]/, [CLOSED]],
  [/^f/, [18]],
  [/^[aá]/, [2]],
  [/^[eé]/, [4]],
  [/^[iíy]/, [6]],
  [/^[oó]/, [8]],
  [/^[uúüw]/, [7]],
  [/^l/, [14]],
  [/^[dtnñ]/, [19]],
];
export function spellSpanish(word: string): number[] {
  const out: number[] = [];
  for (let rest = word; rest;) {
    const found = SPANISH.find(([r]) => r.test(rest));
    out.push(...(found?.[1] ?? []));
    rest = rest.slice(found ? found[0].exec(rest)![0].length : 1);
  }
  return out;
}

export type Book = Record<string, string>;
const plain = (raw: string) => raw.toLowerCase().replace(/’/g, "'");
const parts = (word: string) =>
  word
    .replace(/[^a-z'-]/g, "")
    .split("-")
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
/** The English words a line needs from the book. */
export const wordsIn = (text: string) =>
  text
    .split(/\s+/)
    .map(plain)
    .filter((w) => !/\d/.test(w))
    .flatMap(parts);

/** Each written word as a list of mouths. English needs a word list, because its letters lie. */
export function spell(text: string, lang: Lang, book: Book): number[][] {
  return text.split(/\s+/).map((raw) => {
    const word = plain(raw);
    if (/\d/.test(word)) return [ANY];
    if (lang === "es") return spellSpanish(word.replace(/[^\p{L}]/gu, ""));
    return parts(word).flatMap((w) => (book[w] ? [...book[w]].map((c) => c.charCodeAt(0) - 97) : [ANY]));
  });
}

export type Aligned = {
  events: { id: number; ms: number }[];
  /** When each written word starts, in ms. */
  words: number[];
};

/**
 * `scores[t]` says how likely each mouth is at frame `t`, as logs. Null when the sound isn't this text.
 */
export function align(
  scores: Float32Array[],
  words: number[][],
  frameMs: number,
  firstMs = 0,
): Aligned | null {
  // The line as a row of steps: a pause that may be skipped before each word, then its mouths.
  const steps: { id: number; skip: boolean; word: number }[] = [];
  words.forEach((mouths, word) => {
    steps.push({ id: SILENCE, skip: true, word: -1 });
    // Twice each: no sound is shorter than two frames.
    mouths.forEach((id, i) =>
      steps.push({ id, skip: false, word: i ? -1 : word }, { id, skip: false, word: -1 }),
    );
  });
  steps.push({ id: SILENCE, skip: true, word: -1 });
  const n = steps.length;
  if (scores.length < n) return null;
  const fit = (frame: Float32Array, id: number) => {
    if (id === ANY) return Math.max(...frame) - 1;
    // Lips are already shut, and silent, before a p or a b is heard.
    if (id === CLOSED) return Math.max(frame[CLOSED], frame[SILENCE] - 0.7, -6);
    let best = Math.max(frame[id], -6);
    for (const other of ALIKE[id] ?? []) best = Math.max(best, frame[other] - 0.7);
    return best;
  };
  let now = new Float64Array(n).fill(-Infinity);
  let next = new Float64Array(n);
  // How many steps back we came from: 0, 1 or 2 (over a pause nobody made).
  const from = scores.map(() => new Uint8Array(n));
  scores.forEach((frame, t) => {
    for (let s = 0; s < n; s++) {
      let best = t ? now[s] : s < 2 ? 0 : -Infinity;
      let back = 0;
      if (t && s > 0 && now[s - 1] > best) [best, back] = [now[s - 1], 1];
      if (t && s > 1 && steps[s - 1].skip && now[s - 2] > best) [best, back] = [now[s - 2], 2];
      next[s] = best + fit(frame, steps[s].id);
      from[t][s] = back;
    }
    [now, next] = [next, now];
  });
  let s = now[n - 1] >= now[n - 2] ? n - 1 : n - 2;
  const score = now[s] / scores.length;
  if (!(score > -3)) return null;
  const path = new Int32Array(scores.length);
  for (let t = scores.length - 1; t >= 0; t--) {
    path[t] = s;
    s -= from[t][s];
  }
  const events: Aligned["events"] = [];
  const starts = words.map(() => -1);
  let last = -1;
  path.forEach((step, t) => {
    let { id } = steps[step];
    if (id === ANY) id = scores[t].indexOf(Math.max(...scores[t]));
    if (step !== last && steps[step].word >= 0) starts[steps[step].word] = firstMs + t * frameMs;
    if (id !== events.at(-1)?.id) events.push({ id, ms: firstMs + t * frameMs });
    last = step;
  });
  starts.forEach((ms, i) => (starts[i] = ms < 0 ? (starts[i - 1] ?? 0) : ms));
  return { events, words: starts };
}
