import type { Mouth } from "../Puppet";
import { buildSegments, mouthAt, type Segment } from "./coarticulation";

/** The model names fourteen mouths. Alma has five felt ones. */
const FELT: Record<string, Mouth> = {
  aa: "open",
  E: "wide",
  I: "wide",
  SS: "wide",
  TH: "wide",
  DD: "wide",
  nn: "wide",
  kk: "open",
  O: "round",
  U: "round",
  CH: "round",
  RR: "round",
  PP: "closed",
  FF: "closed",
};
export type Track = {
  segments: Segment[];
  pauses: [from: number, to: number][];
  /** When each written word starts, in ms, if we could match the sound with the text. */
  words?: number[];
};

export function track(events: { id: number; ms: number }[], length: number, words?: number[]): Track {
  const pauses = events.flatMap((e, i): [number, number][] =>
    e.id === 0 ? [[e.ms, events[i + 1]?.ms ?? length]] : [],
  );
  return { segments: buildSegments(events), pauses, words };
}

/** Alma's mouth at `ms` into the sound. */
export function mouthOf({ segments }: Track, ms: number): Mouth {
  const weights = mouthAt(segments, ms);
  let best: Mouth = "rest";
  let most = 0.12; // less than this is a mouth at rest
  for (const [name, w] of Object.entries(weights))
    if (w > most) {
      most = w;
      best = FELT[name] ?? "rest";
    }
  return best;
}

/**
 * Where each sentence starts in the sound: at the pause closest to where we expected it. `guess` is
 * a time for each sentence after the first, in ms.
 */
export function sentenceStarts({ pauses }: Track, guess: number[]): number[] {
  let after = 0;
  return guess.map((g) => {
    const near = pauses
      .filter(([a, b]) => b - a >= 120 && b > after + 200 && Math.abs(b - g) < 1500)
      .sort((x, y) => Math.abs(x[1] - g) - (x[1] - x[0]) - (Math.abs(y[1] - g) - (y[1] - y[0])))[0];
    after = near ? near[1] : Math.max(after, g);
    return after;
  });
}
