import { useEffect, useState } from "react";
import { frameStyle, useStill } from "./felt";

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
  frameStyle("nurse", MOUTHS.indexOf(mouth) * 12 + at, 10, 6);

/** The nurse's face beside what she says. She says `text` once, then keeps the `mood`. */
export function Face({ text = "", mood = "rest" }: { text?: string; mood?: Mouth }) {
  const still = useStill();
  const [at, setAt] = useState(0);
  useEffect(() => {
    setAt(0);
    if (still) return;
    const from = performance.now();
    const id = setInterval(() => setAt((performance.now() - from) / 1000), 1000 / 12);
    return () => clearInterval(id);
  }, [text, still]);
  const letter = text[Math.floor(at * 13)];
  const mouth = still || !letter ? mood : /\p{L}/u.test(letter) ? shape(letter) : "rest";
  return (
    <span className="face" aria-hidden="true">
      <i style={puppet(mouth, still ? 0 : pose(at))} />
    </span>
  );
}
