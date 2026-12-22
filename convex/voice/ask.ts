/** Answers a patient's own question with lines from the approved sheet, or not at all. */
import { offSheet } from "../crew/guards";
import { SHEET } from "../crew/sheet";
import { listen, type Term } from "./listen";

/** What each approved line is about. Word for word answers, so nothing can be invented. */
const ABOUT: Record<number, Term[]> = {
  1: ["wet", "wash", "dry", "cover"],
  2: ["wash"],
  3: ["rub"],
  4: ["pat", "towel", "wet", "dry"],
  6: ["redness", "pain", "pus", "infection"],
  7: ["fever"],
  8: ["open"],
  9: ["bleeding"],
};

export function answerFromSheet(question: string): { lines: number[] } {
  // Medicines, creams and anything else the sheet leaves out go to a person.
  if (offSheet(question)) return { lines: [] };
  const terms = new Set(listen(question).heard.map((h) => h.term));
  const scored = Object.entries(ABOUT)
    .map(([n, about]) => ({ n: Number(n), hits: about.filter((t) => terms.has(t)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.n - b.n);
  const best = scored
    .filter((x) => x.hits === scored[0].hits)
    .slice(0, 2)
    .map((x) => x.n)
    .sort((a, b) => a - b);
  return { lines: best.filter((n) => SHEET.some((l) => l.n === n)) };
}
