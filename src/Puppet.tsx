import { useEffect, useState } from "react";
import { frameStyle, useSheet, useStill } from "./felt";
import { lipsNow } from "./lips";

/** Five replacement mouths and twelve poses, in the order blender/nurse.py renders them. */
const MOUTHS = ["rest", "closed", "open", "wide", "round"] as const;
export type Mouth = (typeof MOUTHS)[number];
/** Poses change six times a second. The two with closed eyes play every other round. */
export const pose = (at: number) => {
  const n = Math.floor(at * 6);
  const p = n % 12;
  return (p === 8 || p === 9) && n % 24 > 12 ? 7 : p;
};
/** Rough mouth shape for a letter. Good enough to read as speech at this size. */
export const shape = (c: string): Mouth =>
  /[aáà]/i.test(c)
    ? "open"
    : /[eéiíy]/i.test(c)
      ? "wide"
      : /[oóuúw]/i.test(c)
        ? "round"
        : /[mbpfv]/i.test(c)
          ? "closed"
          : "rest";

export const puppet = (mouth: Mouth, at: number) =>
  frameStyle("nurse", MOUTHS.indexOf(mouth) * 12 + at, 10, 8);

/** How Alma looks when she isn't talking. Each mood is four poses after the talking frames. */
export type Mood = "warm" | "listen" | "proud" | "care";
const MOOD_AT = { listen: 60, proud: 64, care: 68 };
const SWAY = { listen: 2, proud: 6, care: 2 };

/** Alma beside what she says. She says `text` once, then keeps the `mood`. */
export function Face({
  text = "",
  mood = "warm",
  big = false,
  beat = 0,
}: {
  text?: string;
  mood?: Mood;
  big?: boolean;
  /** She nods each time this grows: she is following, and it says nothing about being right. */
  beat?: number;
}) {
  const still = useStill();
  useSheet(big ? "nurse" : "face");
  const [at, setAt] = useState(0);
  useEffect(() => {
    setAt(0);
    if (still) return;
    const from = performance.now();
    const id = setInterval(() => setAt((performance.now() - from) / 1000), 1000 / 30);
    return () => clearInterval(id);
  }, [text, mood, still]);
  const letter = still ? undefined : text[Math.floor(at * 13)];
  const lips = still || !text ? null : lipsNow();
  const n =
    letter === undefined && !lips && mood !== "warm"
      ? MOOD_AT[mood] + (still ? 0 : Math.floor(at * SWAY[mood]) % 4)
      : MOUTHS.indexOf(lips ?? (letter && /\p{L}/u.test(letter) ? shape(letter) : "rest")) * 12 +
        (still ? 0 : pose(at));
  return (
    <span
      className={`face ${big ? "big" : ""} ${beat ? (beat % 2 ? "nod" : "nod nod-again") : ""}`}
      aria-hidden="true"
    >
      <i style={frameStyle(big ? "nurse" : "face", n, 10, 8)} />
    </span>
  );
}

/** Alma looking over the hem at the top of a page. */
export const PageAlma = ({ mood }: { mood: Mood }) => (
  <div className="page-alma">
    <Face big mood={mood} />
  </div>
);
