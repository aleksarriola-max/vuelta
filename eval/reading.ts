/**
 * How hard our words are to read. Two public formulas, no model:
 * English, the Flesch-Kincaid school grade. Spanish, the Szigriszt-Pazos score read on the INFLESZ scale
 * (higher is easier; above 65 is "fairly easy", above 80 "very easy").
 * They count syllables and sentence length. They can't tell whether a sentence is clear.
 */
import { TOPICS, type Lang } from "../convex/content";
import { CARE_TOPICS } from "../convex/care/checks";
import { GUIDES } from "../convex/care/guides";
import { FOLLOW_UPS, LINES, OPEN_QUESTIONS } from "../convex/voice/lines";

type Text = Record<Lang, string>;
const all = [...TOPICS, ...CARE_TOPICS];
export const SETS: Record<string, Text[]> = {
  "What Alma explains": all.flatMap((t) => [t.scripts.main, t.scripts.reteach]),
  "What she asks": [
    ...all.flatMap((t) => t.questions.map((q) => q.prompt)),
    ...Object.values(OPEN_QUESTIONS).flat(),
  ],
  "Answers and reasons": all.flatMap((t) =>
    t.questions.flatMap((q) => [...q.options.map((o) => o.text), q.why]),
  ),
  "What else she says": [...Object.values(LINES), ...Object.values(FOLLOW_UPS)],
  "Care pages": GUIDES.flatMap((g) => [
    ...g.lines.map((l) => l.text),
    ...g.days.map((d) => d.text),
    ...Object.values(g.flags),
  ]),
};

const words = (s: string) => s.replace(/\d+([.,]\d+)?/g, " ").match(/[\p{L}’']+/gu) ?? [];
export const sentences = (s: string) =>
  s
    .replace(/(\d)[.,](\d)/g, "$1$2")
    .split(/[.!?:]+(?=\s|$)/)
    .filter((p) => words(p).length);

const enSyllables = (w: string) => {
  const s = w.toLowerCase().replace(/[^a-z]/g, "");
  if (s.length <= 3) return 1;
  const core = s.replace(/(?:[^laeiouy]es|[^dt]ed|[^laeiouy]e)$/, (m) => m[0]).replace(/^y/, "");
  return Math.max(1, core.match(/[aeiouy]{1,2}/g)?.length ?? 1);
};
/** Two strong vowels, or a stressed weak one, make two syllables. */
const esSyllables = (w: string) => {
  const s = w
    .toLowerCase()
    .replace(/qu|gu(?=[eiéí])/g, "g")
    .replace(/y$/, "i");
  const groups = s.match(/[aeiouáéíóúü]+/g) ?? [];
  return Math.max(
    1,
    groups.reduce((n, g) => n + (g.match(/[aeoáéóíú]/g)?.length || 1), 0),
  );
};

export function measure(texts: string[], lang: Lang) {
  const parts = texts.flatMap(sentences);
  const w = parts.flatMap(words);
  const perSentence = w.length / parts.length;
  const syllables = w.reduce((n, x) => n + (lang === "en" ? enSyllables(x) : esSyllables(x)), 0) / w.length;
  const score =
    lang === "en" ? 0.39 * perSentence + 11.8 * syllables - 15.59 : 206.835 - 62.3 * syllables - perSentence;
  return { score, perSentence, long: parts.filter((p) => words(p).length > 15).length, parts: parts.length };
}

export const report = () =>
  Object.fromEntries(
    Object.entries(SETS).map(([name, texts]) => [
      name,
      {
        en: measure(
          texts.map((t) => t.en),
          "en",
        ),
        es: measure(
          texts.map((t) => t.es),
          "es",
        ),
      },
    ]),
  );

/** The same measure on the wording of December 22, 2026. Kept as it came out. */
export const BEFORE = {
  "What Alma explains": { en: { score: 2.1, long: 14 }, es: { score: 86.7, long: 15 } },
  "What she asks": { en: { score: 0.7, long: 0 }, es: { score: 95.0, long: 0 } },
  "Answers and reasons": { en: { score: 1.3, long: 0 }, es: { score: 86.2, long: 0 } },
  "What else she says": { en: { score: 1.2, long: 1 }, es: { score: 86.1, long: 2 } },
  "Care pages": { en: { score: 3.0, long: 23 }, es: { score: 83.4, long: 28 } },
};
