/**
 * Finds the patient's own words that decided the answer, so the thread can be
 * sewn under them. For each idea it looks for the shortest run of words that
 * still carries it. No model, and nothing the patient didn't say.
 */
import { understand } from "./understand";

export type Piece = { text: string; kind: "good" | "bad" | null };

export function evidence(topicId: string, attempt: number, raw: string): Piece[] {
  const words = raw.trim().split(/\s+/).filter(Boolean).slice(0, 80);
  const whole = understand(topicId, attempt, words.join(" "));
  const marks: Piece["kind"][] = words.map(() => null);
  const mark = (kind: "good" | "bad", holds: (text: string) => boolean) => {
    for (let size = 1; size <= Math.min(words.length, 12); size++)
      for (let i = 0; i + size <= words.length; i++)
        if (holds(words.slice(i, i + size).join(" "))) {
          for (let k = i; k < i + size; k++) if (marks[k] !== "bad") marks[k] = kind;
          return;
        }
  };
  if (whole.danger) {
    const { danger } = whole;
    mark("bad", (t) => understand(topicId, attempt, t).danger === danger);
  } else {
    for (const idea of whole.ideas)
      mark("good", (t) => {
        const r = understand(topicId, attempt, t);
        return !r.danger && r.ideas.includes(idea);
      });
  }
  const out: Piece[] = [];
  words.forEach((w, i) => {
    const last = out.at(-1);
    if (last && last.kind === marks[i]) last.text += ` ${w}`;
    else out.push({ text: w, kind: marks[i] });
  });
  return out;
}
